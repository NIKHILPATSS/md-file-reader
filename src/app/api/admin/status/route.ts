import { NextRequest, NextResponse } from "next/server";
import { isAdminConfigured, isAdminRequest } from "@/lib/adminAuth";
import { isSyncConfigured } from "@/lib/kv";

export async function GET(req: NextRequest) {
  const adminConfigured = isAdminConfigured();
  return NextResponse.json({
    isAdmin: adminConfigured && isAdminRequest(req),
    adminConfigured,
    storageConfigured: isSyncConfigured(),
  });
}
