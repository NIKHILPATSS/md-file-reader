import { NextRequest, NextResponse } from "next/server";
import { getAllFiles, getIndex, isSyncConfigured, putFile, type RemoteFile } from "@/lib/kv";
import { requireAdmin } from "@/lib/adminAuth";

const MAX_CONTENT_BYTES = 8 * 1024 * 1024; // 8MB safety cap per file

function checkConfigured() {
  if (!isSyncConfigured()) {
    return NextResponse.json(
      { error: "Storage is not configured on this deployment. Add a Vercel KV / Upstash for Redis integration." },
      { status: 503 }
    );
  }
  return null;
}

/** Public: anyone can read the shared library. */
export async function GET() {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const files = await getAllFiles();
  return NextResponse.json({ files });
}

/** Admin-only: add a new file to the shared library. */
export async function POST(req: NextRequest) {
  const configErr = checkConfigured();
  if (configErr) return configErr;
  const authErr = requireAdmin(req);
  if (authErr) return authErr;

  const body = (await req.json()) as Partial<RemoteFile>;
  if (!body.name || typeof body.content !== "string") {
    return NextResponse.json({ error: "Missing name or content." }, { status: 400 });
  }
  if (body.content.length > MAX_CONTENT_BYTES) {
    return NextResponse.json({ error: "File too large (8MB limit)." }, { status: 413 });
  }

  const idx = await getIndex();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const now = Date.now();
  const file: RemoteFile = {
    id,
    name: body.name,
    content: body.content,
    size: body.size ?? body.content.length,
    order: idx.length,
    uploadedAt: now,
    updatedAt: now,
  };
  await putFile(file);
  return NextResponse.json({ file });
}
