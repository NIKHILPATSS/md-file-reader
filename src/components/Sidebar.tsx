"use client";

import { useMemo, useRef, useState, type DragEvent } from "react";
import { FileText, Trash2, UploadCloud, X, Search, GripVertical, Lock, Unlock } from "lucide-react";
import type { MdFile } from "@/lib/cloud";
import { formatBytes } from "@/lib/markdown";

export default function Sidebar({
  files,
  activeId,
  isAdmin,
  onSelect,
  onUpload,
  onDelete,
  onReorder,
  onOpenAdminLogin,
  onLogout,
  onClose,
}: {
  files: MdFile[];
  activeId: string | null;
  isAdmin: boolean;
  onSelect: (id: string) => void;
  onUpload: (fileList: FileList) => void;
  onDelete: (id: string) => void;
  onReorder: (orderedIds: string[]) => void;
  onOpenAdminLogin: () => void;
  onLogout: () => void;
  onClose?: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) => f.name.toLowerCase().includes(q) || f.content.toLowerCase().includes(q)
    );
  }, [files, query]);

  const isFiltering = query.trim().length > 0;

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (!isAdmin) return;
    if (e.dataTransfer.files?.length) onUpload(e.dataTransfer.files);
  };

  const handleItemDrop = (targetId: string) => {
    if (!isAdmin || !dragId || dragId === targetId) {
      setDragId(null);
      setOverId(null);
      return;
    }
    const ids = files.map((f) => f.id);
    const from = ids.indexOf(dragId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;
    ids.splice(from, 1);
    ids.splice(to, 0, dragId);
    onReorder(ids);
    setDragId(null);
    setOverId(null);
  };

  return (
    <div className="flex h-full flex-col bg-bg-raised border-r border-border">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wide uppercase text-text-muted">
          <FileText size={14} className="text-accent" />
          Explorer
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={isAdmin ? onLogout : onOpenAdminLogin}
            className={isAdmin ? "text-accent hover:text-accent-amber" : "text-text-muted hover:text-accent"}
            aria-label={isAdmin ? "Log out of admin" : "Admin login"}
            title={isAdmin ? "Logged in as admin — click to log out" : "Log in as admin to add/delete files"}
          >
            {isAdmin ? <Unlock size={14} /> : <Lock size={14} />}
          </button>
          {onClose && (
            <button onClick={onClose} className="md:hidden text-text-muted hover:text-text" aria-label="Close file list">
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {isAdmin && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mx-3 mt-3 rounded-lg border border-dashed px-3 py-4 text-center transition-colors cursor-pointer ${
            dragging ? "border-accent bg-accent-dim/10" : "border-border hover:border-text-faint"
          }`}
          onClick={() => inputRef.current?.click()}
        >
          <UploadCloud size={18} className="mx-auto mb-1.5 text-text-muted" />
          <p className="text-xs text-text-muted leading-snug">
            Drop .md files here or <span className="text-accent">browse</span>
          </p>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".md,.markdown,.mdx,.txt"
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) onUpload(e.target.files);
              e.target.value = "";
            }}
          />
        </div>
      )}

      {files.length > 0 && (
        <div className="relative mx-3 mt-3">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter files…"
            className="w-full rounded-md border border-border bg-bg-inset py-1.5 pl-7 pr-7 text-xs text-text placeholder:text-text-faint focus:border-accent-dim outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-text-faint hover:text-text"
              aria-label="Clear filter"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      <div className="flex-1 overflow-y-auto mt-3 px-2 pb-3">
        {files.length === 0 ? (
          <p className="text-xs text-text-faint px-2 mt-6 text-center leading-relaxed">
            No files yet.
            <br />
            {isAdmin ? "Upload a markdown file to start reading." : "Ask the admin to add a file to the library."}
          </p>
        ) : filtered.length === 0 ? (
          <p className="text-xs text-text-faint px-2 mt-6 text-center leading-relaxed">
            No files match &ldquo;{query}&rdquo;.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {filtered.map((f) => (
              <li
                key={f.id}
                draggable={isAdmin && !isFiltering}
                onDragStart={() => isAdmin && setDragId(f.id)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (isAdmin && !isFiltering) setOverId(f.id);
                }}
                onDragLeave={() => setOverId((cur) => (cur === f.id ? null : cur))}
                onDrop={() => handleItemDrop(f.id)}
                onDragEnd={() => {
                  setDragId(null);
                  setOverId(null);
                }}
                className={overId === f.id && dragId && dragId !== f.id ? "border-t-2 border-accent" : ""}
              >
                <button
                  onClick={() => onSelect(f.id)}
                  className={`group w-full flex items-center gap-1.5 rounded-md px-2 py-2 text-left text-sm transition-colors ${
                    activeId === f.id
                      ? "bg-accent-dim/20 text-text border border-accent-dim/40"
                      : "text-text-muted hover:bg-white/[0.03] hover:text-text border border-transparent"
                  } ${dragId === f.id ? "opacity-40" : ""}`}
                >
                  {isAdmin && !isFiltering && (
                    <GripVertical size={12} className="text-text-faint shrink-0 cursor-grab opacity-0 group-hover:opacity-100" />
                  )}
                  <FileText size={14} className={activeId === f.id ? "text-accent shrink-0" : "text-text-faint shrink-0"} />
                  <span className="flex-1 truncate font-mono text-[13px]">{f.name}</span>
                  {isAdmin && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(f.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-text-faint hover:text-danger shrink-0"
                      aria-label={`Delete ${f.name}`}
                    >
                      <Trash2 size={13} />
                    </span>
                  )}
                </button>
                <div className="pl-6 pr-2 text-[10px] text-text-faint font-mono">{formatBytes(f.size)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
