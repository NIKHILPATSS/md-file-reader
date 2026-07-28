"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Menu, List as ListIcon, FileText, Sparkles, AlertTriangle } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import Outline from "@/components/Outline";
import StatusBar from "@/components/StatusBar";
import MarkdownView from "@/components/MarkdownView";
import AdminLogin from "@/components/AdminLogin";
import {
  listFiles,
  uploadFile,
  deleteFile,
  reorderFiles,
  fetchStatus,
  logout,
  type MdFile,
  type AdminStatus,
} from "@/lib/cloud";
import { extractHeadings, wordCount, readingTimeMinutes } from "@/lib/markdown";

const REFRESH_INTERVAL_MS = 20_000;

export default function Home() {
  const [files, setFiles] = useState<MdFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [status, setStatus] = useState<AdminStatus>({ isAdmin: false, adminConfigured: false, storageConfigured: true });
  const [notice, setNotice] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const f = await listFiles();
      setFiles(f);
      setActiveId((cur) => cur ?? f[0]?.id ?? null);
      setNotice(null);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not reach the shared library.");
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [f, s] = await Promise.all([listFiles().catch((e) => {
        setNotice(e instanceof Error ? e.message : "Could not reach the shared library.");
        return [] as MdFile[];
      }), fetchStatus()]);
      if (cancelled) return;
      setFiles(f);
      if (f.length > 0) setActiveId(f[0].id);
      setStatus(s);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Auto-refresh so files added/removed by the admin on any device show up here
  // without any manual push/pull step.
  useEffect(() => {
    const interval = setInterval(refresh, REFRESH_INTERVAL_MS);
    const onFocus = () => refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  // Fall back to the first file when nothing is explicitly selected (e.g. after a delete),
  // without needing a separate effect that re-triggers renders.
  const effectiveActiveId = activeId ?? files[0]?.id ?? null;

  const activeFile = useMemo(
    () => files.find((f) => f.id === effectiveActiveId) ?? null,
    [files, effectiveActiveId]
  );

  const headings = useMemo(() => (activeFile ? extractHeadings(activeFile.content) : []), [activeFile]);
  const words = useMemo(() => (activeFile ? wordCount(activeFile.content) : 0), [activeFile]);
  const minutes = readingTimeMinutes(words);

  const handleUpload = useCallback(async (fileList: FileList) => {
    const incoming = Array.from(fileList).filter(
      (f) => /\.(md|markdown|mdx|txt)$/i.test(f.name) || f.type === "text/markdown" || f.type === "text/plain"
    );
    try {
      let firstId: string | null = null;
      for (const file of incoming) {
        const content = await file.text();
        const record = await uploadFile({ name: file.name, content, size: file.size });
        if (!firstId) firstId = record.id;
      }
      if (firstId) {
        await refresh();
        setActiveId(firstId);
        setSidebarOpen(false);
      }
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Upload failed.");
    }
  }, [refresh]);

  const handleDelete = useCallback(async (id: string) => {
    try {
      await deleteFile(id);
      setFiles((prev) => prev.filter((f) => f.id !== id));
      setActiveId((cur) => (cur === id ? null : cur));
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Delete failed.");
    }
  }, []);

  const handleReorder = useCallback(async (orderedIds: string[]) => {
    // optimistic local reorder
    setFiles((prev) => {
      const byId = new Map(prev.map((f) => [f.id, f]));
      return orderedIds.map((id, i) => ({ ...byId.get(id)!, order: i }));
    });
    try {
      await reorderFiles(orderedIds);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Reorder failed.");
      refresh();
    }
  }, [refresh]);

  const handleLogout = useCallback(async () => {
    await logout();
    setStatus((s) => ({ ...s, isAdmin: false }));
  }, []);

  return (
    <div className="flex h-dvh flex-col bg-bg text-text">
      {/* top bar */}
      <header className="flex items-center gap-3 border-b border-border bg-bg-raised px-3 py-2.5 shrink-0">
        <button
          onClick={() => setSidebarOpen(true)}
          className="md:hidden text-text-muted hover:text-text"
          aria-label="Open file list"
        >
          <Menu size={18} />
        </button>
        <div className="flex items-center gap-1.5 font-semibold text-sm tracking-tight">
          <Sparkles size={15} className="text-accent" />
          <span>Nikhil&apos;s Tech</span>
        </div>
        <div className="flex-1 min-w-0 text-center hidden sm:block">
          {activeFile && (
            <span className="font-mono text-xs text-text-muted truncate inline-block max-w-[60%]">
              {activeFile.name}
            </span>
          )}
        </div>
        <button
          onClick={() => setOutlineOpen(true)}
          className="lg:hidden text-text-muted hover:text-text ml-auto md:ml-0"
          aria-label="Open outline"
        >
          <ListIcon size={18} />
        </button>
      </header>

      {notice && (
        <div className="flex items-center gap-2 border-b border-border bg-bg-inset px-3 py-1.5 text-[11px] text-accent-amber shrink-0">
          <AlertTriangle size={12} className="shrink-0" />
          <span className="truncate">{notice}</span>
        </div>
      )}

      <div className="flex flex-1 min-h-0">
        {/* desktop sidebar */}
        <div className="hidden md:block w-60 shrink-0">
          <Sidebar
            files={files}
            activeId={effectiveActiveId}
            isAdmin={status.isAdmin}
            onSelect={setActiveId}
            onUpload={handleUpload}
            onDelete={handleDelete}
            onReorder={handleReorder}
            onOpenAdminLogin={() => setAdminLoginOpen(true)}
            onLogout={handleLogout}
          />
        </div>

        {/* mobile sidebar drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
            <div className="absolute left-0 top-0 h-full w-72 max-w-[85%]">
              <Sidebar
                files={files}
                activeId={effectiveActiveId}
                isAdmin={status.isAdmin}
                onSelect={(id) => {
                  setActiveId(id);
                  setSidebarOpen(false);
                }}
                onUpload={handleUpload}
                onDelete={handleDelete}
                onReorder={handleReorder}
                onOpenAdminLogin={() => setAdminLoginOpen(true)}
                onLogout={handleLogout}
                onClose={() => setSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* main reading pane */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
            {loading ? (
              <p className="text-text-faint text-sm font-mono">loading…</p>
            ) : activeFile ? (
              <MarkdownView content={activeFile.content} />
            ) : (
              <EmptyState isAdmin={status.isAdmin} onUpload={handleUpload} />
            )}
          </div>
        </main>

        {/* desktop outline */}
        <div className="hidden lg:block w-64 shrink-0">
          <Outline headings={headings} />
        </div>

        {/* mobile/tablet outline drawer */}
        {outlineOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setOutlineOpen(false)} />
            <div className="absolute right-0 top-0 h-full w-72 max-w-[85%]">
              <Outline headings={headings} onClose={() => setOutlineOpen(false)} onNavigate={() => setOutlineOpen(false)} />
            </div>
          </div>
        )}
      </div>

      <StatusBar fileName={activeFile?.name ?? null} size={activeFile?.size ?? 0} words={words} minutes={minutes} />

      {adminLoginOpen && (
        <AdminLogin
          adminConfigured={status.adminConfigured}
          onClose={() => setAdminLoginOpen(false)}
          onLoggedIn={() => setStatus((s) => ({ ...s, isAdmin: true }))}
        />
      )}
    </div>
  );
}

function EmptyState({ isAdmin, onUpload }: { isAdmin: boolean; onUpload: (files: FileList) => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-24 text-text-muted">
      <FileText size={32} className="text-text-faint mb-4" />
      <h1 className="text-lg font-semibold text-text mb-1.5">No file open</h1>
      <p className="text-sm max-w-sm mb-6">
        {isAdmin
          ? "Upload a Markdown file from the explorer panel, or drop one in to start reading — code blocks, tables and formatting are preserved exactly."
          : "No files in the library yet. Ask the admin to add one — it'll show up here automatically."}
      </p>
      {isAdmin && (
        <label className="cursor-pointer rounded-md border border-border bg-bg-raised px-4 py-2 text-xs font-mono text-accent hover:border-accent-dim transition-colors">
          choose a file
          <input
            type="file"
            multiple
            accept=".md,.markdown,.mdx,.txt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onUpload(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      )}
    </div>
  );
}
