import { randomUUID } from "crypto";
import { readFile } from "fs/promises";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import { privateApiUnavailableResponse } from "@/services/deployment/private-api-guard";
import { getMediaFromR2 } from "@/services/storage/r2-portfolio-storage";
import { saveUploadedMedia } from "@/services/storage/uploaded-media-storage";

export const runtime = "nodejs";

const DOCX_DIRECTORY = path.resolve(process.cwd(), "public/uploads");
const LEGACY_DOCX_DIRECTORY = path.resolve(process.cwd(), "data/docx-files");

export async function POST(request: NextRequest) {
  const unavailable = await privateApiUnavailableResponse('/api/docx-files');
  if (unavailable) return unavailable;

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".docx")) {
      return NextResponse.json({ error: "Hãy chọn một file .docx." }, { status: 400 });
    }
    if (file.size > 30 * 1024 * 1024) {
      return NextResponse.json({ error: "File DOCX vượt quá giới hạn 30 MB." }, { status: 413 });
    }

    const id = randomUUID();
    const data = await file.arrayBuffer();
    const savedUrl = await saveUploadedMedia(`${id}.docx`, data, file.type || 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    return NextResponse.json({
      id,
      url: `/api/docx-files?id=${id}&name=${encodeURIComponent(file.name)}`,
      fileName: file.name,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Không thể lưu file DOCX." },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  const unavailable = await privateApiUnavailableResponse('/api/docx-files');
  if (unavailable) return unavailable;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ error: "File DOCX không hợp lệ." }, { status: 400 });
  }
  const object = await getMediaFromR2(`uploads/${id}.docx`);
  try {
    const data = object
      ? Buffer.from(object.body)
      : await readFile(path.join(DOCX_DIRECTORY, `${id}.docx`)).catch(() =>
          readFile(path.join(LEGACY_DOCX_DIRECTORY, `${id}.docx`)),
        );
    const rawName = request.nextUrl.searchParams.get("name") ?? `${id}.docx`;
    const safeName = rawName.replace(/[\r\n"\\/]/g, "_").slice(0, 180) || `${id}.docx`;
    return new NextResponse(data, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(safeName)}`,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Không tìm thấy file DOCX." }, { status: 404 });
  }
}
