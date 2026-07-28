import { NextRequest, NextResponse } from "next/server";
import { reorder, isSyncConfigured } from "@/lib/kv";
import { requireAdmin } from "@/lib/adminAuth";

/** Admin-only: persist a new display order for the shared library. */
export async function PUT(req: NextRequest) {
  if (!isSyncConfigured()) {
    return NextResponse.json(
      { error: "Storage is not configured on this deployment. Add a Vercel KV / Upstash for Redis integration." },
      { status: 503 }
    );
  }
  const authErr = requireAdmin(req);
  if (authErr) return authErr;

  const body = (await req.json()) as { orderedIds?: unknown };
  if (!Array.isArray(body.orderedIds) || !body.orderedIds.every((v) => typeof v === "string")) {
    return NextResponse.json({ error: "orderedIds must be an array of strings." }, { status: 400 });
  }
  await reorder(body.orderedIds as string[]);
  return NextResponse.json({ ok: true });
}
