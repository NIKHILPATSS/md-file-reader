"use client";

import { useEffect, useState } from "react";
import { CloudOff, Cloud, RefreshCw, UploadCloud, DownloadCloud, X, Copy, Check } from "lucide-react";
import {
  checkSyncConfigured,
  generateCode,
  getSavedCode,
  saveCode,
  getLastSyncedAt,
  pushAll,
  pullAll,
} from "@/lib/sync";

function timeAgo(ts: number | null): string {
  if (!ts) return "never";
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 10) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  return `${h}h ago`;
}

export default function SyncPanel({ onClose, onSynced }: { onClose: () => void; onSynced: () => void }) {
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [code, setCode] = useState<string | null>(() => getSavedCode());
  const [inputCode, setInputCode] = useState("");
  const [lastSynced, setLastSynced] = useState<number | null>(() => getLastSyncedAt());
  const [busy, setBusy] = useState<"push" | "pull" | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    checkSyncConfigured().then(setConfigured);
  }, []);

  const handleCreate = () => {
    const c = generateCode();
    setCode(c);
    saveCode(c);
    setMessage("New sync code created. Enter this same code on your other devices to link them.");
  };

  const handleJoin = () => {
    const c = inputCode.trim().toUpperCase();
    if (!c) return;
    setCode(c);
    saveCode(c);
    setInputCode("");
    setMessage(null);
  };

  const handleLeave = () => {
    setCode(null);
    saveCode(null);
    setMessage(null);
  };

  const handlePush = async () => {
    if (!code) return;
    setBusy("push");
    setProgress({ done: 0, total: 0 });
    try {
      const { pushed } = await pushAll(code, (done, total) => setProgress({ done, total }));
      setLastSynced(getLastSyncedAt());
      setMessage(`Pushed ${pushed} file${pushed === 1 ? "" : "s"} to the cloud.`);
    } catch {
      setMessage("Push failed. Check your connection and try again.");
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const handlePull = async () => {
    if (!code) return;
    setBusy("pull");
    setProgress({ done: 0, total: 0 });
    try {
      const { pulled, skipped } = await pullAll(code, (done, total) => setProgress({ done, total }));
      setLastSynced(getLastSyncedAt());
      setMessage(`Pulled ${pulled} new/updated file${pulled === 1 ? "" : "s"}, ${skipped} already up to date.`);
      onSynced();
    } catch {
      setMessage("Pull failed. Check your connection and try again.");
    } finally {
      setBusy(null);
      setProgress(null);
    }
  };

  const handleCopy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 sm:pt-28" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-lg border border-border bg-bg-raised shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Cloud size={15} className="text-accent" />
            Cross-device sync
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="px-4 py-4 space-y-4">
          {configured === false && (
            <div className="rounded-md border border-border-soft bg-bg-inset p-3 text-xs text-text-muted leading-relaxed">
              <div className="flex items-center gap-1.5 text-accent-amber mb-1.5">
                <CloudOff size={13} />
                <span className="font-medium">Not configured</span>
              </div>
              Sync needs a small cloud store. In your Vercel project, add the{" "}
              <span className="text-text font-mono">Upstash for Redis</span> (or Vercel KV) integration from the
              Storage tab — it wires up the environment variables automatically, no code changes needed. Redeploy
              afterward.
            </div>
          )}

          {configured && !code && (
            <div className="space-y-3">
              <p className="text-xs text-text-muted leading-relaxed">
                Create a sync code on this device, then enter the same code on your other devices to keep the same
                files everywhere.
              </p>
              <button
                onClick={handleCreate}
                className="w-full rounded-md bg-accent-dim/20 border border-accent-dim/40 text-accent text-sm py-2 hover:border-accent transition-colors"
              >
                Create new sync code
              </button>
              <div className="flex items-center gap-2">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[10px] text-text-faint uppercase tracking-wide">or</span>
                <div className="h-px flex-1 bg-border" />
              </div>
              <div className="flex gap-2">
                <input
                  value={inputCode}
                  onChange={(e) => setInputCode(e.target.value)}
                  placeholder="Enter existing code"
                  className="flex-1 min-w-0 rounded-md border border-border bg-bg-inset px-3 py-2 text-sm font-mono uppercase tracking-widest text-text placeholder:text-text-faint placeholder:tracking-normal placeholder:normal-case focus:border-accent-dim outline-none"
                  maxLength={12}
                />
                <button
                  onClick={handleJoin}
                  disabled={!inputCode.trim()}
                  className="rounded-md border border-border px-3 text-xs text-text-muted hover:text-text hover:border-text-faint disabled:opacity-40"
                >
                  Join
                </button>
              </div>
            </div>
          )}

          {configured && code && (
            <div className="space-y-3">
              <div>
                <div className="text-[10px] uppercase tracking-wide text-text-faint mb-1">Sync code</div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 rounded-md border border-border bg-bg-inset px-3 py-2 font-mono text-lg tracking-[0.3em] text-accent text-center">
                    {code}
                  </div>
                  <button
                    onClick={handleCopy}
                    className="shrink-0 rounded-md border border-border p-2.5 text-text-muted hover:text-text hover:border-text-faint"
                    aria-label="Copy code"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={handlePush}
                  disabled={busy !== null}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-border py-2 text-xs text-text-muted hover:text-accent hover:border-accent-dim disabled:opacity-50"
                >
                  {busy === "push" ? <RefreshCw size={13} className="animate-spin" /> : <UploadCloud size={13} />}
                  Push
                </button>
                <button
                  onClick={handlePull}
                  disabled={busy !== null}
                  className="flex items-center justify-center gap-1.5 rounded-md border border-border py-2 text-xs text-text-muted hover:text-accent hover:border-accent-dim disabled:opacity-50"
                >
                  {busy === "pull" ? <RefreshCw size={13} className="animate-spin" /> : <DownloadCloud size={13} />}
                  Pull
                </button>
              </div>

              {progress && progress.total > 0 && (
                <div className="text-[11px] font-mono text-text-faint text-center">
                  {progress.done} / {progress.total}
                </div>
              )}

              <div className="text-[11px] text-text-faint text-center">Last synced: {timeAgo(lastSynced)}</div>

              <button onClick={handleLeave} className="w-full text-[11px] text-text-faint hover:text-danger">
                Leave this sync group
              </button>
            </div>
          )}

          {message && <p className="text-xs text-accent leading-relaxed">{message}</p>}

          <p className="text-[10px] text-text-faint leading-relaxed border-t border-border-soft pt-3">
            Anyone with your sync code can read and write these files — treat it like a password. Push sends this
            device&apos;s files to the cloud; pull downloads anything new or updated from the cloud.
          </p>
        </div>
      </div>
    </div>
  );
}
