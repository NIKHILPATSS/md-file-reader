"use client";

import { FileCode2, Clock, Type } from "lucide-react";
import { formatBytes } from "@/lib/markdown";

export default function StatusBar({
  fileName,
  size,
  words,
  minutes,
}: {
  fileName: string | null;
  size: number;
  words: number;
  minutes: number;
}) {
  return (
    <div className="flex items-center gap-4 border-t border-border bg-bg-raised px-3 py-1.5 text-[11px] font-mono text-text-faint overflow-x-auto whitespace-nowrap">
      <span className="flex items-center gap-1.5 text-accent">
        <FileCode2 size={12} />
        {fileName ?? "no file selected"}
      </span>
      {fileName && (
        <>
          <span className="hidden sm:inline">{formatBytes(size)}</span>
          <span className="flex items-center gap-1.5">
            <Type size={12} />
            {words.toLocaleString()} words
          </span>
          <span className="flex items-center gap-1.5">
            <Clock size={12} />
            {minutes} min read
          </span>
          <span className="ml-auto hidden sm:inline text-text-faint">markdown</span>
        </>
      )}
    </div>
  );
}
