import GithubSlugger from "github-slugger";

export interface Heading {
  depth: number;
  text: string;
  id: string;
}

const FENCE_RE = /^(```|~~~)/;

export function extractHeadings(content: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let inFence = false;

  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (FENCE_RE.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const match = /^(#{1,4})\s+(.*)$/.exec(line);
    if (!match) continue;

    const depth = match[1].length;
    const text = match[2].replace(/#+\s*$/, "").trim();
    if (!text) continue;

    headings.push({ depth, text, id: slugger.slug(text) });
  }

  return headings;
}

export function wordCount(content: string): number {
  const stripped = content
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/[#>*_\-[\]()!]/g, " ");
  const words = stripped.trim().split(/\s+/).filter(Boolean);
  return words.length;
}

export function readingTimeMinutes(words: number): number {
  return Math.max(1, Math.round(words / 220));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
