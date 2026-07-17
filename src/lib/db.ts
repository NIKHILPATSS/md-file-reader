import { get, set, del, keys } from "idb-keyval";

export interface MdFile {
  id: string;
  name: string;
  content: string;
  size: number;
  uploadedAt: number;
  updatedAt: number;
  order: number;
}

const INDEX_KEY = "md-reader:index";

async function getIndex(): Promise<string[]> {
  const idx = await get<string[]>(INDEX_KEY);
  return idx ?? [];
}

async function setIndex(ids: string[]): Promise<void> {
  await set(INDEX_KEY, ids);
}

export async function listFiles(): Promise<MdFile[]> {
  const ids = await getIndex();
  const files = await Promise.all(ids.map((id) => get<MdFile>(`md-reader:file:${id}`)));
  const clean = files.filter((f): f is MdFile => Boolean(f));

  // migrate any records saved before `order`/`updatedAt` existed
  let needsMigration = false;
  clean.forEach((f, i) => {
    if (typeof f.order !== "number") {
      f.order = i;
      f.updatedAt = f.updatedAt ?? f.uploadedAt;
      needsMigration = true;
    }
  });
  if (needsMigration) {
    await Promise.all(clean.map((f) => set(`md-reader:file:${f.id}`, f)));
  }

  return clean.sort((a, b) => a.order - b.order);
}

export async function saveFile(file: {
  id?: string;
  name: string;
  content: string;
  size: number;
  uploadedAt?: number;
  updatedAt?: number;
  order?: number;
}): Promise<MdFile> {
  const existingIds = await getIndex();
  const id = file.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
  const now = Date.now();
  const record: MdFile = {
    id,
    name: file.name,
    content: file.content,
    size: file.size,
    uploadedAt: file.uploadedAt ?? now,
    updatedAt: file.updatedAt ?? now,
    order: file.order ?? existingIds.length,
  };
  await set(`md-reader:file:${id}`, record);
  if (!existingIds.includes(id)) {
    await setIndex([...existingIds, id]);
  }
  return record;
}

export async function deleteFile(id: string): Promise<void> {
  await del(`md-reader:file:${id}`);
  const ids = await getIndex();
  await setIndex(ids.filter((i) => i !== id));
}

export async function reorderFiles(orderedIds: string[]): Promise<void> {
  await Promise.all(
    orderedIds.map(async (id, i) => {
      const f = await get<MdFile>(`md-reader:file:${id}`);
      if (f) await set(`md-reader:file:${id}`, { ...f, order: i });
    })
  );
}

export async function clearAll(): Promise<void> {
  const ids = await getIndex();
  await Promise.all(ids.map((id) => del(`md-reader:file:${id}`)));
  await setIndex([]);
}

export async function debugKeyCount(): Promise<number> {
  return (await keys()).length;
}
