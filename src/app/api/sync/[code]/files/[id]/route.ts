import { NextRequest, NextResponse } from "next/server";
import { getFile, putFile, removeFile, isSyncConfigured, type RemoteFile } from "@/lib/kv";

const MAX_CONTENT_BYTES = 8 * 1024 * 1024; // 8MB safety cap per file

function checkConfigured() {
  if (!isSyncConfigured()) {
    return NextResponse.json(
      { error: "Sync is not configured on this deployment. Add a Vercel KV / Upstash for Redis integration." },
      { status: 503 }
    );
  }
  return null;
}

function checkCode(code: string) {
  if (!/^[a-zA-Z0-9-]{4,32}$/.test(code)) {
    return NextResponse.json({ error: "Invalid sync code." }, { status: 400 });
  }
  return null;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string; id: string }> }) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const { code, id } = await params;
  const codeErr = checkCode(code);
  if (codeErr) return codeErr;

  const file = await getFile(code, id);
  if (!file) return NextResponse.json({ error: "File not found." }, { status: 404 });
  return NextResponse.json({ file });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ code: string; id: string }> }) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const { code, id } = await params;
  const codeErr = checkCode(code);
  if (codeErr) return codeErr;

  const body = (await req.json()) as Partial<RemoteFile>;
  if (!body.name || typeof body.content !== "string") {
    return NextResponse.json({ error: "Missing name or content." }, { status: 400 });
  }
  if (body.content.length > MAX_CONTENT_BYTES) {
    return NextResponse.json({ error: "File too large to sync (8MB limit)." }, { status: 413 });
  }

  const file: RemoteFile = {
    id,
    name: body.name,
    content: body.content,
    size: body.size ?? body.content.length,
    order: body.order ?? 0,
    uploadedAt: body.uploadedAt ?? Date.now(),
    updatedAt: body.updatedAt ?? Date.now(),
  };
  await putFile(code, file);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ code: string; id: string }> }) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const { code, id } = await params;
  const codeErr = checkCode(code);
  if (codeErr) return codeErr;

  await removeFile(code, id);
  return NextResponse.json({ ok: true });
}
