# Claude Code Project Guide

`AGENTS.md` is the project policy source of truth. Read it when starting a genuinely new task or when scope/policy changed; do not reload this file and the entire checklist/handover on every prompt. For status, consult the concise current handover first, then open only the relevant checklist/live-progress subsection.

## Context-efficient workflow

1. Restate the task internally as goal, scope, constraints, verification and next step. Carry this compact state across follow-up prompts; do not re-read/re-summarize unchanged context.
2. Load only relevant files and skills. Skill adapters in `.claude/skills/` are thin entry points to authoritative bundles under `.agent/skills/` and `.github/skills/`; read only a selected skill's required entry/references, never every plugin/skill at startup.
3. Use MCP only if a directly relevant MCP tool is available and materially better for the current task. Make narrow calls; do not list all MCP servers/tools or retrieve broad context. Use local search/read for repo code.
4. Compact context when the task changes or context is approaching its limit. Preserve a brief checkpoint (goal, decisions, changed paths, tests, next step); don't run `/compact` mechanically for each prompt.
5. Do not install/configure plugins, MCP servers, skills, packages, hooks, or background processes unless explicitly asked.

## Available project skill adapters

- `/graphify` — `.agent/skills/graphify/SKILL.md`; use only when explicitly asked to build/query the local knowledge graph.
- `/ponytail` — `.agent/skills/ponytail/SKILL.md`; minimal-change workflow, on request or when the user asks for simplicity.
- `/ui-ux-pro-max` — `.agent/skills/ui-ux-pro-max/SKILL.md`; UI/design tasks only.
- `/using-superpowers` — `.github/skills/using-superpowers/SKILL.md`; invoke for its applicable engineering workflow, not as a mandatory preamble.
- `/using-agent-skills` — `.github/skills/using-agent-skills/SKILL.md`; catalog/router, then load only a relevant specific skill.
- `reanimate` / `taste` — global skills may be available in Claude Code; invoke only when their task triggers apply. Do not reread their entire installation on unrelated tasks.

Follow project boundaries and safety rules in `AGENTS.md`. Never stop/restart ports `3000`, `3220`, `3222`; do not overwrite active `.next`; preserve user changes; do not commit/push/merge/deploy unless asked.
