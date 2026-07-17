import { listFiles, saveFile, deleteFile, type MdFile } from "./db";

export interface SyncStatus {
  configured: boolean;
  code: string | null;
  lastSyncedAt: number | null;
}

const CODE_KEY = "md-reader:sync-code";
const LAST_SYNC_KEY = "md-reader:sync-last";

export function getSavedCode(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(CODE_KEY);
}

export function saveCode(code: string | null): void {
  if (typeof window === "undefined") return;
  if (code) localStorage.setItem(CODE_KEY, code);
  else localStorage.removeItem(CODE_KEY);
}

export function getLastSyncedAt(): number | null {
  if (typeof window === "undefined") return null;
  const v = localStorage.getItem(LAST_SYNC_KEY);
  return v ? Number(v) : null;
}

function setLastSyncedAt(ts: number) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LAST_SYNC_KEY, String(ts));
}

export function generateCode(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no ambiguous chars
  let out = "";
  for (let i = 0; i < 6; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  return out;
}

interface RemoteFileMeta {
  id: string;
  name: string;
  size: number;
  order: number;
  uploadedAt: number;
  updatedAt: number;
}

export async function checkSyncConfigured(): Promise<boolean> {
  try {
    const res = await fetch("/api/sync/PING00");
    if (res.status === 503) return false;
    return true;
  } catch {
    return false;
  }
}

/** Upload every local file's current state to the cloud under this code. */
export async function pushAll(
  code: string,
  onProgress?: (done: number, total: number) => void
): Promise<{ pushed: number }> {
  const files = await listFiles();
  let done = 0;
  for (const f of files) {
    await fetch(`/api/sync/${code}/files/${f.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: f.name,
        content: f.content,
        size: f.size,
        order: f.order,
        uploadedAt: f.uploadedAt,
        updatedAt: f.updatedAt,
      }),
    });
    done++;
    onProgress?.(done, files.length);
  }
  setLastSyncedAt(Date.now());
  return { pushed: done };
}

/**
 * Pull the cloud index and download any file that's new or newer than the
 * local copy. Local-only files are left untouched (never deleted by a pull).
 */
export async function pullAll(
  code: string,
  onProgress?: (done: number, total: number) => void
): Promise<{ pulled: number; skipped: number }> {
  const indexRes = await fetch(`/api/sync/${code}`);
  if (!indexRes.ok) throw new Error("Could not reach sync service.");
  const { index }: { index: RemoteFileMeta[] } = await indexRes.json();

  const local = await listFiles();
  const localById = new Map(local.map((f) => [f.id, f]));

  let pulled = 0;
  let skipped = 0;
  let done = 0;
  for (const meta of index) {
    const existing = localById.get(meta.id);
    const isNewer = !existing || meta.updatedAt > existing.updatedAt;
    if (isNewer) {
      const fileRes = await fetch(`/api/sync/${code}/files/${meta.id}`);
      if (fileRes.ok) {
        const { file } = (await fileRes.json()) as { file: MdFile };
        await saveFile({ ...file });
        pulled++;
      }
    } else {
      skipped++;
    }
    done++;
    onProgress?.(done, index.length);
  }
  setLastSyncedAt(Date.now());
  return { pulled, skipped };
}

export async function pushOne(code: string, file: MdFile): Promise<void> {
  await fetch(`/api/sync/${code}/files/${file.id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(file),
  });
}

export async function removeOne(code: string, id: string): Promise<void> {
  await fetch(`/api/sync/${code}/files/${id}`, { method: "DELETE" }).catch(() => {});
}

// re-exported for convenience where callers only have sync utilities imported
export { deleteFile as _deleteLocalFile };
