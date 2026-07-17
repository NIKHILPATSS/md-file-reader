# Sourcefile — Markdown Reader

A distraction-free Markdown reader: upload large `.md` files and read them with full formatting fidelity — tables, task lists, blockquotes, and syntax-highlighted code blocks with copy buttons — on laptop, tablet, or phone.

- **Storage:** files are saved in your browser's IndexedDB (via `idb-keyval`), so they persist across reloads on that device.
- **Reading aids:** a VS Code–style file explorer, a scroll-spy outline / table of contents, and a status bar with word count + estimated reading time.
- **Search:** filter the file list by name or content from the search box above the explorer list.
- **Reorder:** drag files in the explorer list to reorder them (disabled while a filter is active).
- **Cross-device sync (optional):** link devices with a short shared code so the same files show up everywhere.
- **Responsive:** the explorer and outline collapse into slide-over drawers on narrow screens.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

**Option A — Vercel CLI (fastest)**

```bash
npm install -g vercel
vercel
```

Then `vercel --prod` to ship it live. No config needed — Vercel auto-detects Next.js.

**Option B — GitHub + Vercel dashboard**

1. Push this folder to a new GitHub repo:
   ```bash
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin <your-repo-url>
   git push -u origin main
   ```
2. Go to https://vercel.com/new, import the repo, and click **Deploy**.

## Enabling cross-device sync (optional)

Sync works without any code changes, but needs a small cloud key-value store attached to your Vercel project:

1. Open your project on vercel.com → **Storage** tab → **Create Database**.
2. Choose **Upstash for Redis** (or **Vercel KV**, same underlying service) — the free tier is plenty for this.
3. Connect it to your project. Vercel automatically adds the `KV_REST_API_URL` / `KV_REST_API_TOKEN` environment variables.
4. Redeploy (Vercel usually does this automatically after connecting storage).

Once configured, open the cloud icon in the sidebar, tap **Create new sync code**, and enter that same code on your other devices. Use **Push** to upload the current device's files to the cloud, and **Pull** to download anything new or updated. Anyone with the code can read/write those files, so treat it like a password — this is meant for syncing your own devices, not public sharing.

Without this integration, sync gracefully shows a setup notice and the rest of the app works exactly as before (local-only, per device).

## Notes on large files

- Files are read entirely into memory and rendered in one pass — fine for typical docs, including files with thousands of lines. Extremely large files (tens of MB) may render slower since there's no virtualization yet.
- IndexedDB storage limits vary by browser but are generally hundreds of MB to a few GB, far beyond `localStorage`'s ~5–10MB cap.
- Synced files are capped at 8MB each to stay within typical KV plan limits.
- Supported extensions: `.md`, `.markdown`, `.mdx`, `.txt`.
