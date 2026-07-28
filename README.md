# Sourcefile — Markdown Reader

A distraction-free Markdown reader: upload large `.md` files and read them with full formatting fidelity — tables, task lists, blockquotes, and syntax-highlighted code blocks with copy buttons — on laptop, tablet, or phone.

- **Storage:** files live in one shared cloud library (Vercel KV / Upstash Redis). Whatever's uploaded shows up on every device automatically — no manual sync, no codes to enter.
- **Access control:** anyone can open and read the library. Only an admin (password-gated) can add or delete files.
- **Reading aids:** a VS Code–style file explorer, a scroll-spy outline / table of contents, and a status bar with word count + estimated reading time.
- **Search:** filter the file list by name or content from the search box above the explorer list.
- **Reorder:** admins can drag files in the explorer list to reorder them (disabled while a filter is active).
- **Responsive:** the explorer and outline collapse into slide-over drawers on narrow screens.

## Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Required setup

This app needs two things configured before it's usable — without them it still runs, but shows a setup notice instead of files.

### 1. Cloud storage (required — this is what makes files show up everywhere)

1. Open your project on vercel.com → **Storage** tab → **Create Database**.
2. Choose **Upstash for Redis** (or **Vercel KV**, same underlying service) — the free tier is plenty for this.
3. Connect it to your project. Vercel automatically adds the `KV_REST_API_URL` / `KV_REST_API_TOKEN` environment variables.
4. Redeploy (Vercel usually does this automatically after connecting storage).

Every device that opens the app reads from this same store, and the file list quietly refreshes every ~20 seconds (and whenever the tab regains focus), so anything an admin adds or removes elsewhere appears automatically — nothing to push or pull.

### 2. Admin password (required — this is what locks down who can add/delete)

1. In your Vercel project → **Settings → Environment Variables**, add `ADMIN_PASSWORD` with a password of your choosing.
2. Redeploy.

Without this set, nobody (including you) can add or delete files — the app treats "not configured" as locked, not open, so it fails safe.

Anyone who opens the app can read and search the library. To add or remove files, click the lock icon in the sidebar and enter the admin password — that unlocks upload/delete/reorder on that browser (via an httpOnly session cookie, good for 30 days). Logging in on one device does not affect other devices; each browser logs in independently.

## Deploy to Vercel

**Option A — Vercel CLI (fastest)**

```bash
npm install -g vercel
vercel
```

Then `vercel --prod` to ship it live. No config needed for the app itself — Vercel auto-detects Next.js. (You still need the storage + admin password steps above.)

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

## Notes on large files

- Files are read entirely into memory and rendered in one pass — fine for typical docs, including files with thousands of lines. Extremely large files (tens of MB) may render slower since there's no virtualization yet.
- Files are capped at 8MB each to stay within typical KV plan limits.
- Supported extensions: `.md`, `.markdown`, `.mdx`, `.txt`.
