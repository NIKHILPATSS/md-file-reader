"use client";

import { useEffect, useState } from "react";
import { List, X } from "lucide-react";
import type { Heading } from "@/lib/markdown";

export default function Outline({
  headings,
  onClose,
  onNavigate,
}: {
  headings: Heading[];
  onClose?: () => void;
  onNavigate?: () => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (headings.length === 0) return;
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          const topMost = visible.reduce((a, b) => (a.boundingClientRect.top < b.boundingClientRect.top ? a : b));
          setActiveId(topMost.target.id);
        }
      },
      { rootMargin: "-72px 0px -75% 0px", threshold: 0 }
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  return (
    <div className="flex h-full flex-col bg-bg-raised border-l border-border">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2 text-xs font-medium tracking-wide uppercase text-text-muted">
          <List size={14} className="text-accent" />
          Outline
        </div>
        {onClose && (
          <button onClick={onClose} className="lg:hidden text-text-muted hover:text-text" aria-label="Close outline">
            <X size={16} />
          </button>
        )}
      </div>
      <div className="flex-1 overflow-y-auto py-3 px-2">
        {headings.length === 0 ? (
          <p className="text-xs text-text-faint px-2">No headings found.</p>
        ) : (
          <ul className="space-y-0.5">
            {headings.map((h, i) => (
              <li key={`${h.id}-${i}`}>
                <a
                  href={`#${h.id}`}
                  onClick={onNavigate}
                  className={`block truncate rounded px-2 py-1 text-[12.5px] font-mono transition-colors ${
                    activeId === h.id ? "text-accent bg-accent-dim/15" : "text-text-muted hover:text-text"
                  }`}
                  style={{ paddingLeft: `${(h.depth - 1) * 0.75 + 0.5}rem` }}
                >
                  {h.text}
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
