"use client";

import { useState } from "react";
import { Lock, X } from "lucide-react";
import { login } from "@/lib/cloud";

export default function AdminLogin({
  adminConfigured,
  onClose,
  onLoggedIn,
}: {
  adminConfigured: boolean;
  onClose: () => void;
  onLoggedIn: () => void;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!password) return;
    setBusy(true);
    setError(null);
    try {
      await login(password);
      onLoggedIn();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-20 sm:pt-28" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-lg border border-border bg-bg-raised shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            <Lock size={15} className="text-accent" />
            Admin login
          </div>
          <button onClick={onClose} className="text-text-muted hover:text-text" aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="px-4 py-4 space-y-3">
          {!adminConfigured ? (
            <div className="rounded-md border border-border-soft bg-bg-inset p-3 text-xs text-text-muted leading-relaxed">
              <div className="flex items-center gap-1.5 text-accent-amber mb-1.5">
                <Lock size={13} />
                <span className="font-medium">Not configured</span>
              </div>
              Admin access needs a password set on this deployment. In your Vercel project, add an{" "}
              <span className="text-text font-mono">ADMIN_PASSWORD</span> environment variable and redeploy.
            </div>
          ) : (
            <>
              <p className="text-xs text-text-muted leading-relaxed">
                Everyone can read these files. Only the admin can add or delete files — log in below to unlock those
                actions on this device.
              </p>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                placeholder="Admin password"
                autoFocus
                className="w-full rounded-md border border-border bg-bg-inset px-3 py-2 text-sm text-text placeholder:text-text-faint focus:border-accent-dim outline-none"
              />
              {error && <p className="text-xs text-danger">{error}</p>}
              <button
                onClick={handleSubmit}
                disabled={busy || !password}
                className="w-full rounded-md bg-accent-dim/20 border border-accent-dim/40 text-accent text-sm py-2 hover:border-accent transition-colors disabled:opacity-40"
              >
                {busy ? "Checking…" : "Log in"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
