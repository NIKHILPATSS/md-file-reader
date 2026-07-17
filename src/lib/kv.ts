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

const indexKey = (code: string) => `sync:${code}:index`;
const fileKey = (code: string, id: string) => `sync:${code}:file:${id}`;

export async function getIndex(code: string): Promise<RemoteFileMeta[]> {
  const idx = await kv.get<RemoteFileMeta[]>(indexKey(code));
  return idx ?? [];
}

async function setIndex(code: string, meta: RemoteFileMeta[]): Promise<void> {
  await kv.set(indexKey(code), meta);
}

export async function getFile(code: string, id: string): Promise<RemoteFile | null> {
  return (await kv.get<RemoteFile>(fileKey(code, id))) ?? null;
}

export async function putFile(code: string, file: RemoteFile): Promise<void> {
  await kv.set(fileKey(code, file.id), file);
  const idx = await getIndex(code);
  const meta: RemoteFileMeta = {
    id: file.id,
    name: file.name,
    size: file.size,
    order: file.order,
    uploadedAt: file.uploadedAt,
    updatedAt: file.updatedAt,
  };
  const next = [...idx.filter((m) => m.id !== file.id), meta];
  await setIndex(code, next);
}

export async function removeFile(code: string, id: string): Promise<void> {
  await kv.del(fileKey(code, id));
  const idx = await getIndex(code);
  await setIndex(code, idx.filter((m) => m.id !== id));
}
