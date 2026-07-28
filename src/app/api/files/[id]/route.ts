import { NextRequest, NextResponse } from "next/server";
import { getFile, putFile, removeFile, isSyncConfigured, type RemoteFile } from "@/lib/kv";
import { requireAdmin } from "@/lib/adminAuth";

function checkConfigured() {
  if (!isSyncConfigured()) {
    return NextResponse.json(
      { error: "Storage is not configured on this deployment. Add a Vercel KV / Upstash for Redis integration." },
      { status: 503 }
    );
  }
  return null;
}

/** Public: anyone can read a file's content. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const { id } = await params;
  const file = await getFile(id);
  if (!file) return NextResponse.json({ error: "File not found." }, { status: 404 });
  return NextResponse.json({ file });
}

/** Admin-only: edit an existing file's name/content. */
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const authErr = requireAdmin(req);
  if (authErr) return authErr;

  const { id } = await params;
  const existing = await getFile(id);
  if (!existing) return NextResponse.json({ error: "File not found." }, { status: 404 });

  const body = (await req.json()) as Partial<RemoteFile>;
  const file: RemoteFile = {
    ...existing,
    name: body.name ?? existing.name,
    content: typeof body.content === "string" ? body.content : existing.content,
    size: body.size ?? existing.size,
    updatedAt: Date.now(),
  };
  await putFile(file);
  return NextResponse.json({ file });
}

/** Admin-only: remove a file from the shared library. */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const authErr = requireAdmin(req);
  if (authErr) return authErr;

  const { id } = await params;
  await removeFile(id);
  return NextResponse.json({ ok: true });
}
