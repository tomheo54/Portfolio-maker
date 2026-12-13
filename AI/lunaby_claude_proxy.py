#!/usr/bin/env python3
"""
Lightweight Anthropic-to-OpenAI protocol bridge for Claude Code -> Lunaby API
with built-in Restrict Rules (model allowlist, secret leak guard, blocked tools, rate limit).
Uses Python 3 standard library only (zero pip dependencies).

PowerShell Usage:
  $env:LUNABY_API_KEY = "your_api_key"
  $env:LUNABY_BASE_URL = "https://api.lunie.dev/v1"   # or your Heroku/proxy URL
  $env:LUNABY_MODEL = "lunaby-pro"
  python lunaby_claude_proxy.py
"""

import http.client
import json
import os
import re
import ssl
import threading
import time
import uuid
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

PROXY_HOST = os.environ.get("PROXY_HOST", "127.0.0.1")
PROXY_PORT = int(os.environ.get("PROXY_PORT", "2933"))
LUNABY_BASE_URL = os.environ.get("LUNABY_BASE_URL", "https://api.lunie.dev/v1").rstrip("/")
LUNABY_API_KEY = os.environ.get("LUNABY_API_KEY", "")
LUNABY_MODEL = os.environ.get("LUNABY_MODEL", "lunaby-pro")
REQUEST_TIMEOUT = int(os.environ.get("REQUEST_TIMEOUT", "120"))

# ==============================================================================
# RESTRICT RULES (Chỉnh sửa trực tiếp các rule bảo vệ tại đây)
# ==============================================================================
# 1. Chỉ cho phép các model nằm trong danh sách sau (đặt None để cho phép tất cả)
ALLOWED_MODELS = {"lunaby", "lunaby-pro"}

# 2. Giới hạn số request / phút (0 = không giới hạn)
RATE_LIMIT_RPM = 30

# 3. Danh sách tool của Claude Code bị chặn không cho model gọi (ví dụ: {"WebFetch"})
BLOCKED_TOOLS: set[str] = set()

# 4. Chặn gửi nội dung nhạy cảm (private key, AWS key...) lên proxy bên thứ ba
BLOCK_SECRET_LEAKS = True
SECRET_PATTERNS = [
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"\bAKIA[0-9A-Z]{16}\b"),
    re.compile(r"\bghp_[A-Za-z0-9]{36}\b"),
]

# 5. Rule hệ thống ép buộc chèn vào mọi request (để rỗng "" nếu không muốn chèn)
ENFORCE_SYSTEM_RULE = ""
# ==============================================================================

_rate_lock = threading.Lock()
_request_timestamps: deque[float] = deque()


def _check_rate_limit() -> tuple[bool, int]:
    if RATE_LIMIT_RPM <= 0:
        return True, 0
    now = time.monotonic()
    with _rate_lock:
        while _request_timestamps and now - _request_timestamps[0] >= 60.0:
            _request_timestamps.popleft()
        if len(_request_timestamps) >= RATE_LIMIT_RPM:
            retry_after = max(1, int(60.0 - (now - _request_timestamps[0])))
            return False, retry_after
        _request_timestamps.append(now)
    return True, 0


def _extract_text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for item in content:
            if isinstance(item, dict) and item.get("type") == "text":
                parts.append(item.get("text", ""))
            elif isinstance(item, str):
                parts.append(item)
        return "\n".join(p for p in parts if p)
    return ""


def _resolve_model(requested_model: str) -> str:
    if LUNABY_MODEL.lower() == "passthrough":
        return requested_model
    if requested_model.startswith("claude-"):
        return LUNABY_MODEL
    return requested_model or LUNABY_MODEL


def validate_and_apply_rules(anth_req: dict, oai_req: dict) -> tuple[int, str] | None:
    """Return (http_status, error_message) if a restrict rule is violated, else None."""
    target_model = oai_req.get("model", "")
    if ALLOWED_MODELS is not None and target_model not in ALLOWED_MODELS:
        return 403, f"Model '{target_model}' is blocked by restrict rule (allowed: {sorted(ALLOWED_MODELS)})."

    if BLOCK_SECRET_LEAKS:
        for msg in oai_req.get("messages", []):
            text = str(msg.get("content") or "")
            for pat in SECRET_PATTERNS:
                if pat.search(text):
                    return 403, "Blocked by restrict rule: potential secret or private key detected in prompt."

    if BLOCKED_TOOLS and oai_req.get("tools"):
        oai_req["tools"] = [
            t for t in oai_req["tools"]
            if (t.get("function") or {}).get("name") not in BLOCKED_TOOLS
        ]
        if not oai_req["tools"]:
            oai_req.pop("tools", None)

    return None


def anthropic_to_openai(payload: dict) -> dict:
    oai_messages = []

    sys_parts = []
    if ENFORCE_SYSTEM_RULE.strip():
        sys_parts.append(ENFORCE_SYSTEM_RULE.strip())
    if payload.get("system"):
        sys_text = _extract_text(payload["system"])
        if sys_text:
            sys_parts.append(sys_text)
    if sys_parts:
        oai_messages.append({"role": "system", "content": "\n\n".join(sys_parts)})

    for msg in payload.get("messages", []):
        role = msg.get("role", "user")
        content = msg.get("content", "")

        if isinstance(content, str):
            oai_messages.append({"role": role, "content": content})
            continue

        if not isinstance(content, list):
            oai_messages.append({"role": role, "content": str(content)})
            continue

        text_parts = []
        tool_calls = []
        tool_results = []

        for block in content:
            if not isinstance(block, dict):
                continue
            btype = block.get("type")
            if btype == "text":
                text_parts.append(block.get("text", ""))
            elif btype == "tool_use":
                tool_calls.append({
                    "id": block.get("id") or f"call_{uuid.uuid4().hex[:12]}",
                    "type": "function",
                    "function": {
                        "name": block.get("name", ""),
                        "arguments": json.dumps(block.get("input", {}), ensure_ascii=False),
                    },
                })
            elif btype == "tool_result":
                raw_res = block.get("content", "")
                res_text = raw_res if isinstance(raw_res, str) else _extract_text(raw_res) or json.dumps(raw_res, ensure_ascii=False)
                tool_results.append({
                    "role": "tool",
                    "tool_call_id": block.get("tool_use_id", ""),
                    "content": res_text,
                })

        if role == "assistant":
            assistant_msg = {"role": "assistant", "content": "\n".join(text_parts) if text_parts else None}
            if tool_calls:
                assistant_msg["tool_calls"] = tool_calls
            oai_messages.append(assistant_msg)
        else:
            if text_parts:
                oai_messages.append({"role": role, "content": "\n".join(text_parts)})
            oai_messages.extend(tool_results)

    oai_req = {
        "model": _resolve_model(payload.get("model", "")),
        "messages": oai_messages,
        "stream": bool(payload.get("stream", False)),
    }

    if "max_tokens" in payload:
        oai_req["max_tokens"] = payload["max_tokens"]
    if "temperature" in payload:
        oai_req["temperature"] = payload["temperature"]
    if "top_p" in payload:
        oai_req["top_p"] = payload["top_p"]
    if "stop_sequences" in payload:
        oai_req["stop"] = payload["stop_sequences"]

    if payload.get("tools"):
        oai_req["tools"] = [
            {
                "type": "function",
                "function": {
                    "name": t.get("name", ""),
                    "description": t.get("description", ""),
                    "parameters": t.get("input_schema", {"type": "object", "properties": {}}),
                },
            }
            for t in payload["tools"]
        ]

    tool_choice = payload.get("tool_choice")
    if isinstance(tool_choice, dict):
        tc_type = tool_choice.get("type")
        if tc_type == "auto":
            oai_req["tool_choice"] = "auto"
        elif tc_type == "any":
            oai_req["tool_choice"] = "required"
        elif tc_type == "tool" and tool_choice.get("name"):
            oai_req["tool_choice"] = {"type": "function", "function": {"name": tool_choice["name"]}}

    return oai_req


def _map_stop_reason(reason: str | None) -> str:
    return {
        "stop": "end_turn",
        "length": "max_tokens",
        "tool_calls": "tool_use",
        "content_filter": "end_turn",
    }.get(reason or "stop", "end_turn")


def openai_to_anthropic(oai_resp: dict, requested_model: str) -> dict:
    choice = (oai_resp.get("choices") or [{}])[0]
    message = choice.get("message") or {}
    content_blocks = []

    text = message.get("content")
    if text:
        content_blocks.append({"type": "text", "text": text})

    for tc in message.get("tool_calls") or []:
        fn = tc.get("function") or {}
        raw_args = fn.get("arguments", "{}")
        try:
            parsed_args = json.loads(raw_args) if raw_args else {}
        except json.JSONDecodeError:
            parsed_args = {"raw": raw_args}
        content_blocks.append({
            "type": "tool_use",
            "id": tc.get("id") or f"toolu_{uuid.uuid4().hex[:12]}",
            "name": fn.get("name", ""),
            "input": parsed_args,
        })

    if not content_blocks:
        content_blocks.append({"type": "text", "text": ""})

    usage = oai_resp.get("usage") or {}
    return {
        "id": oai_resp.get("id") or f"msg_{uuid.uuid4().hex[:16]}",
        "type": "message",
        "role": "assistant",
        "model": requested_model or oai_resp.get("model", LUNABY_MODEL),
        "content": content_blocks,
        "stop_reason": _map_stop_reason(choice.get("finish_reason")),
        "stop_sequence": None,
        "usage": {
            "input_tokens": usage.get("prompt_tokens", 0),
            "output_tokens": usage.get("completion_tokens", 0),
        },
    }


def _open_upstream(path_suffix: str, method: str, body_bytes: bytes | None, api_key: str):
    parsed = urlparse(LUNABY_BASE_URL)
    base_path = parsed.path.rstrip("/")
    target_path = f"{base_path}{path_suffix}"

    if parsed.scheme == "https":
        conn = http.client.HTTPSConnection(parsed.hostname, parsed.port or 443, timeout=REQUEST_TIMEOUT, context=ssl.create_default_context())
    else:
        conn = http.client.HTTPConnection(parsed.hostname, parsed.port or 80, timeout=REQUEST_TIMEOUT)

    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
    }
    conn.request(method, target_path, body=body_bytes, headers=headers)
    return conn, conn.getresponse()


class LunabyProxyHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, format, *args):
        print(f"[proxy] {self.address_string()} - {format % args}")

    def _send_json(self, status: int, data: dict):
        raw = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _send_sse(self, event_name: str, data: dict):
        payload = f"event: {event_name}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n".encode("utf-8")
        self.wfile.write(payload)
        self.wfile.flush()

    def _get_api_key(self) -> str:
        if LUNABY_API_KEY:
            return LUNABY_API_KEY
        x_key = self.headers.get("x-api-key")
        if x_key:
            return x_key.strip()
        auth = self.headers.get("Authorization", "")
        if auth.lower().startswith("bearer "):
            return auth[7:].strip()
        return ""

    def do_GET(self):
        if self.path.startswith("/health"):
            self._send_json(200, {
                "status": "ok",
                "upstream": LUNABY_BASE_URL,
                "default_model": LUNABY_MODEL,
                "allowed_models": sorted(ALLOWED_MODELS) if ALLOWED_MODELS is not None else "all",
                "rate_limit_rpm": RATE_LIMIT_RPM,
            })
            return
        if self.path.startswith("/v1/models"):
            models = sorted(ALLOWED_MODELS) if ALLOWED_MODELS is not None else ["lunaby", "lunaby-pro"]
            self._send_json(200, {
                "object": "list",
                "data": [{"id": m, "object": "model", "owned_by": "lunaby"} for m in models],
            })
            return
        self._send_json(404, {"error": {"type": "not_found", "message": f"Unknown path: {self.path}"}})

    def do_POST(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw_body = self.rfile.read(length) if length > 0 else b"{}"

        if self.path.startswith("/v1/messages/count_tokens"):
            est_tokens = max(1, len(raw_body) // 4)
            self._send_json(200, {"input_tokens": est_tokens})
            return

        if not self.path.startswith("/v1/messages"):
            self._send_json(404, {"error": {"type": "not_found", "message": f"Unknown path: {self.path}"}})
            return

        allowed, retry_after = _check_rate_limit()
        if not allowed:
            self._send_json(429, {"type": "error", "error": {"type": "rate_limit_error", "message": f"Rate limit exceeded. Retry after {retry_after}s."}})
            return

        try:
            anth_req = json.loads(raw_body.decode("utf-8"))
        except json.JSONDecodeError as exc:
            self._send_json(400, {"error": {"type": "invalid_request_error", "message": str(exc)}})
            return

        api_key = self._get_api_key()
        if not api_key:
            self._send_json(401, {"error": {"type": "authentication_error", "message": "Missing LUNABY_API_KEY or x-api-key"}})
            return

        requested_model = anth_req.get("model", LUNABY_MODEL)
        oai_req = anthropic_to_openai(anth_req)

        violation = validate_and_apply_rules(anth_req, oai_req)
        if violation is not None:
            status_code, err_msg = violation
            self._send_json(status_code, {"type": "error", "error": {"type": "permission_error", "message": err_msg}})
            return

        oai_body = json.dumps(oai_req, ensure_ascii=False).encode("utf-8")

        conn = None
        try:
            conn, upstream_resp = _open_upstream("/chat/completions", "POST", oai_body, api_key)

            if upstream_resp.status >= 400:
                err_raw = upstream_resp.read().decode("utf-8", errors="replace")
                self._send_json(upstream_resp.status, {
                    "type": "error",
                    "error": {"type": "api_error", "message": err_raw},
                })
                return

            if not oai_req["stream"]:
                resp_raw = upstream_resp.read().decode("utf-8")
                oai_json = json.loads(resp_raw)
                self._send_json(200, openai_to_anthropic(oai_json, requested_model))
                return

            # Streaming SSE translation (OpenAI -> Anthropic)
            self.send_response(200)
            self.send_header("Content-Type", "text/event-stream; charset=utf-8")
            self.send_header("Cache-Control", "no-cache")
            self.send_header("Connection", "close")
            self.end_headers()

            msg_id = f"msg_{uuid.uuid4().hex[:16]}"
            self._send_sse("message_start", {
                "type": "message_start",
                "message": {
                    "id": msg_id,
                    "type": "message",
                    "role": "assistant",
                    "model": requested_model,
                    "content": [],
                    "stop_reason": None,
                    "stop_sequence": None,
                    "usage": {"input_tokens": 0, "output_tokens": 0},
                },
            })

            next_block_idx = 0
            text_block_idx = None
            tool_block_indices = {}
            finish_reason = "end_turn"
            output_tokens = 0

            while True:
                line_bytes = upstream_resp.readline()
                if not line_bytes:
                    break
                line = line_bytes.decode("utf-8", errors="replace").strip()
                if not line.startswith("data:"):
                    continue
                data_str = line[5:].strip()
                if data_str == "[DONE]":
                    break

                try:
                    chunk = json.loads(data_str)
                except json.JSONDecodeError:
                    continue

                if chunk.get("usage"):
                    output_tokens = chunk["usage"].get("completion_tokens", output_tokens)

                choices = chunk.get("choices") or []
                if not choices:
                    continue
                choice = choices[0]
                if choice.get("finish_reason"):
                    finish_reason = _map_stop_reason(choice["finish_reason"])

                delta = choice.get("delta") or {}

                if delta.get("content"):
                    if text_block_idx is None:
                        text_block_idx = next_block_idx
                        next_block_idx += 1
                        self._send_sse("content_block_start", {
                            "type": "content_block_start",
                            "index": text_block_idx,
                            "content_block": {"type": "text", "text": ""},
                        })
                    self._send_sse("content_block_delta", {
                        "type": "content_block_delta",
                        "index": text_block_idx,
                        "delta": {"type": "text_delta", "text": delta["content"]},
                    })

                for tc in delta.get("tool_calls") or []:
                    tc_idx = tc.get("index", 0)
                    if tc_idx not in tool_block_indices:
                        if text_block_idx is not None:
                            self._send_sse("content_block_stop", {"type": "content_block_stop", "index": text_block_idx})
                            text_block_idx = None
                        block_idx = next_block_idx
                        next_block_idx += 1
                        tool_block_indices[tc_idx] = block_idx
                        fn = tc.get("function") or {}
                        self._send_sse("content_block_start", {
                            "type": "content_block_start",
                            "index": block_idx,
                            "content_block": {
                                "type": "tool_use",
                                "id": tc.get("id") or f"toolu_{uuid.uuid4().hex[:12]}",
                                "name": fn.get("name", ""),
                                "input": {},
                            },
                        })
                    block_idx = tool_block_indices[tc_idx]
                    args_part = (tc.get("function") or {}).get("arguments")
                    if args_part:
                        self._send_sse("content_block_delta", {
                            "type": "content_block_delta",
                            "index": block_idx,
                            "delta": {"type": "input_json_delta", "partial_json": args_part},
                        })

            if text_block_idx is not None:
                self._send_sse("content_block_stop", {"type": "content_block_stop", "index": text_block_idx})
            for block_idx in tool_block_indices.values():
                self._send_sse("content_block_stop", {"type": "content_block_stop", "index": block_idx})

            self._send_sse("message_delta", {
                "type": "message_delta",
                "delta": {"stop_reason": finish_reason, "stop_sequence": None},
                "usage": {"output_tokens": output_tokens},
            })
            self._send_sse("message_stop", {"type": "message_stop"})
            self.close_connection = True

        except Exception as exc:
            self._send_json(502, {"type": "error", "error": {"type": "api_error", "message": str(exc)}})
        finally:
            if conn:
                conn.close()


if __name__ == "__main__":
    server = ThreadingHTTPServer((PROXY_HOST, PROXY_PORT), LunabyProxyHandler)
    print(f"Lunaby <-> Claude Code proxy listening on http://{PROXY_HOST}:{PROXY_PORT}")
    print(f"Upstream: {LUNABY_BASE_URL} | Default model: {LUNABY_MODEL} | Allowed: {ALLOWED_MODELS}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nProxy stopped.")