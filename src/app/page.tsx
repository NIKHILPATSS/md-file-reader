"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { Menu, List as ListIcon, FileText, Sparkles } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import Outline from "@/components/Outline";
import StatusBar from "@/components/StatusBar";
import MarkdownView from "@/components/MarkdownView";
import SyncPanel from "@/components/SyncPanel";
import { listFiles, saveFile, deleteFile, reorderFiles, type MdFile } from "@/lib/db";
import { extractHeadings, wordCount, readingTimeMinutes } from "@/lib/markdown";

export default function Home() {
  const [files, setFiles] = useState<MdFile[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  const refresh = useCallback(() => {
    listFiles().then((f) => {
      setFiles(f);
      setActiveId((cur) => cur ?? f[0]?.id ?? null);
    });
  }, []);

  useEffect(() => {
    listFiles().then((f) => {
      setFiles(f);
      if (f.length > 0) setActiveId(f[0].id);
      setLoading(false);
    });
  }, []);

  const activeFile = useMemo(() => files.find((f) => f.id === activeId) ?? null, [files, activeId]);

  const headings = useMemo(() => (activeFile ? extractHeadings(activeFile.content) : []), [activeFile]);
  const words = useMemo(() => (activeFile ? wordCount(activeFile.content) : 0), [activeFile]);
  const minutes = readingTimeMinutes(words);

  const handleUpload = useCallback(async (fileList: FileList) => {
    const incoming = Array.from(fileList).filter(
      (f) => /\.(md|markdown|mdx|txt)$/i.test(f.name) || f.type === "text/markdown" || f.type === "text/plain"
    );
    const saved: MdFile[] = [];
    for (const file of incoming) {
      const content = await file.text();
      const record = await saveFile({ name: file.name, content, size: file.size });
      saved.push(record);
    }
    if (saved.length > 0) {
      const all = await listFiles();
      setFiles(all);
      setActiveId(saved[0].id);
      setSidebarOpen(false);
    }
  }, []);

  const handleDelete = useCallback(
    async (id: string) => {
      await deleteFile(id);
      setFiles((prev) => {
        const next = prev.filter((f) => f.id !== id);
        if (activeId === id) setActiveId(next[0]?.id ?? null);
        return next;
      });
    },
    [activeId]
  );

  const handleReorder = useCallback(async (orderedIds: string[]) => {
    // optimistic local reorder
    setFiles((prev) => {
      const byId = new Map(prev.map((f) => [f.id, f]));
      return orderedIds.map((id, i) => ({ ...byId.get(id)!, order: i }));
    });
    await reorderFiles(orderedIds);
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

      <div className="flex flex-1 min-h-0">
        {/* desktop sidebar */}
        <div className="hidden md:block w-60 shrink-0">
          <Sidebar
            files={files}
            activeId={activeId}
            onSelect={setActiveId}
            onUpload={handleUpload}
            onDelete={handleDelete}
            onReorder={handleReorder}
            onOpenSync={() => setSyncOpen(true)}
          />
        </div>

        {/* mobile sidebar drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
            <div className="absolute left-0 top-0 h-full w-72 max-w-[85%]">
              <Sidebar
                files={files}
                activeId={activeId}
                onSelect={(id) => {
                  setActiveId(id);
                  setSidebarOpen(false);
                }}
                onUpload={handleUpload}
                onDelete={handleDelete}
                onReorder={handleReorder}
                onOpenSync={() => setSyncOpen(true)}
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
              <EmptyState onUpload={handleUpload} />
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

      {syncOpen && <SyncPanel onClose={() => setSyncOpen(false)} onSynced={refresh} />}
    </div>
  );
}

function EmptyState({ onUpload }: { onUpload: (files: FileList) => void }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-24 text-text-muted">
      <FileText size={32} className="text-text-faint mb-4" />
      <h1 className="text-lg font-semibold text-text mb-1.5">No file open</h1>
      <p className="text-sm max-w-sm mb-6">
        Upload a Markdown file from the explorer panel, or drop one in to start reading — code blocks, tables and
        formatting are preserved exactly.
      </p>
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
    </div>
  );
}
