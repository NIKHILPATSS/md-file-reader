export interface MdFile {
  id: string;
  name: string;
  content: string;
  size: number;
  uploadedAt: number;
  updatedAt: number;
  order: number;
}

export interface AdminStatus {
  isAdmin: boolean;
  adminConfigured: boolean;
  storageConfigured: boolean;
}

async function errorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.error === "string") return data.error;
  } catch {
    // ignore parse failures
  }
  return `Request failed (${res.status}).`;
}

/** Whether this browser is logged in as admin, and whether the deployment is set up at all. */
export async function fetchStatus(): Promise<AdminStatus> {
  try {
    const res = await fetch("/api/admin/status", { cache: "no-store" });
    if (!res.ok) return { isAdmin: false, adminConfigured: false, storageConfigured: false };
    return (await res.json()) as AdminStatus;
  } catch {
    return { isAdmin: false, adminConfigured: false, storageConfigured: false };
  }
}

export async function login(password: string): Promise<void> {
  const res = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
}

export async function logout(): Promise<void> {
  await fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
}

/** The full shared library — same files on every device. */
export async function listFiles(): Promise<MdFile[]> {
  const res = await fetch("/api/files", { cache: "no-store" });
  if (!res.ok) throw new Error(await errorMessage(res));
  const { files } = (await res.json()) as { files: MdFile[] };
  return files.slice().sort((a, b) => a.order - b.order);
}

export async function uploadFile(file: { name: string; content: string; size: number }): Promise<MdFile> {
  const res = await fetch("/api/files", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(file),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
  const { file: saved } = (await res.json()) as { file: MdFile };
  return saved;
}

export async function deleteFile(id: string): Promise<void> {
  const res = await fetch(`/api/files/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error(await errorMessage(res));
}

export async function reorderFiles(orderedIds: string[]): Promise<void> {
  const res = await fetch("/api/files/reorder", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderedIds }),
  });
  if (!res.ok) throw new Error(await errorMessage(res));
}
