"use client";

import { useState, useRef, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

function getText(node: ReactNode): string {
  if (typeof node === "string") return node;
  if (typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getText).join("");
  if (node && typeof node === "object" && "props" in node) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return getText((node as any).props?.children);
  }
  return "";
}

export default function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const preRef = useRef<HTMLPreElement>(null);
  const langMatch = /language-(\w+)/.exec(className ?? "");
  const lang = langMatch?.[1] ?? "text";

  const handleCopy = async () => {
    const text = getText(children);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable, ignore silently
    }
  };

  return (
    <div className="code-block not-prose">
      <div className="code-block-head">
        <span>{lang}</span>
        <button type="button" className="copy-btn" onClick={handleCopy}>
          {copied ? (
            <span className="inline-flex items-center gap-1">
              <Check size={11} /> copied
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <Copy size={11} /> copy
            </span>
          )}
        </button>
      </div>
      <pre ref={preRef}>
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}
