import { kv } from "@vercel/kv";

export function isSyncConfigured(): boolean {
  return Boolean(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
}

export interface RemoteFileMeta {
  id: string;
  name: string;
  size: number;
  order: number;
  uploadedAt: number;
  updatedAt: number;
}

export interface RemoteFile extends RemoteFileMeta {
  content: string;
}

// A single shared library — every device reads and writes the same keys.
const INDEX_KEY = "library:index";
const fileKey = (id: string) => `library:file:${id}`;

export async function getIndex(): Promise<RemoteFileMeta[]> {
  const idx = await kv.get<RemoteFileMeta[]>(INDEX_KEY);
  return (idx ?? []).slice().sort((a, b) => a.order - b.order);
}

async function setIndex(meta: RemoteFileMeta[]): Promise<void> {
  await kv.set(INDEX_KEY, meta);
}

export async function getFile(id: string): Promise<RemoteFile | null> {
  return (await kv.get<RemoteFile>(fileKey(id))) ?? null;
}

/** Full library — metadata plus content, in display order. */
export async function getAllFiles(): Promise<RemoteFile[]> {
  const idx = await getIndex();
  const files = await Promise.all(idx.map((m) => getFile(m.id)));
  return files.filter((f): f is RemoteFile => Boolean(f));
}

export async function putFile(file: RemoteFile): Promise<void> {
  await kv.set(fileKey(file.id), file);
  const idx = await getIndex();
  const meta: RemoteFileMeta = {
    id: file.id,
    name: file.name,
    size: file.size,
    order: file.order,
    uploadedAt: file.uploadedAt,
    updatedAt: file.updatedAt,
  };
  const next = [...idx.filter((m) => m.id !== file.id), meta];
  await setIndex(next);
}

export async function removeFile(id: string): Promise<void> {
  await kv.del(fileKey(id));
  const idx = await getIndex();
  await setIndex(idx.filter((m) => m.id !== id));
}

export async function reorder(orderedIds: string[]): Promise<void> {
  const idx = await getIndex();
  const byId = new Map(idx.map((m) => [m.id, m]));
  const next: RemoteFileMeta[] = [];
  orderedIds.forEach((id, i) => {
    const m = byId.get(id);
    if (m) next.push({ ...m, order: i });
  });
  // include any files not present in orderedIds (shouldn't normally happen) at the end
  idx.forEach((m) => {
    if (!orderedIds.includes(m.id)) next.push(m);
  });
  await setIndex(next);
}
