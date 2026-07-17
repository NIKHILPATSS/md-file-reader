import { NextRequest, NextResponse } from "next/server";
import { getIndex, isSyncConfigured } from "@/lib/kv";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  if (!isSyncConfigured()) {
    return NextResponse.json(
      { error: "Sync is not configured on this deployment. Add a Vercel KV / Upstash for Redis integration." },
      { status: 503 }
    );
  }
  const { code } = await params;
  if (!/^[a-zA-Z0-9-]{4,32}$/.test(code)) {
    return NextResponse.json({ error: "Invalid sync code." }, { status: 400 });
  }
  const index = await getIndex(code);
  return NextResponse.json({ index });
}
