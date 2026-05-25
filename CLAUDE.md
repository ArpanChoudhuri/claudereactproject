# CLAUDE.md
We are building the app specified in @spec/md. Read that file for general architecture guidelines or to docublecheck the database structure, tech stack or application archirechture.

Keep your replies extremely consise and focus on conveying the key information. No unnecessary fluff, no long code snippets.

Whenever working with any third party library or something similar, you MUST look at the official documentation to ensure that you are working with upto date information. Use the DocsExplorer.md subagent under .CLAUDEPROJECT/.claude/agents folder for efficient documentation lookup.

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

A note-taking web app where authenticated users create, edit, delete, and publicly share rich-text notes. See `spec.md` for the full technical specification.

## Tech Stack

- **Runtime:** Bun (dev + production)
- **Framework:** Next.js (App Router) + TypeScript
- **Styling:** TailwindCSS (+ `@tailwindcss/typography` for read-only prose rendering — `bun add @tailwindcss/typography`)
- **Database:** SQLite via Bun's native SQLite client (raw SQL, no ORM), file at `data/app.db`
- **Auth:** better-auth
- **Editor:** TipTap v3 (`@tiptap/react`, `@tiptap/starter-kit` installed; `@tiptap/extension-code` and `@tiptap/extension-code-block` need `bun add`)
- **Validation:** `zod` (installed) — use at API route boundaries
- **IDs/slugs:** `nanoid` (needs `bun add nanoid`) for `public_slug` generation

## Commands

```bash
bun dev          # development server
bun build        # production build
bun start        # production server
bun run lint     # ESLint
bun run scripts/init-db.ts   # initialize/migrate SQLite schema
```

## Architecture

### Layered structure

```
lib/db.ts          # SQLite singleton + query/get/run helpers
lib/notes.ts       # Note repository functions (all enforce user_id scoping)
app/api/           # Next.js Route Handlers (JSON REST endpoints)
app/(auth)/        # login/register pages
app/dashboard/     # authenticated note list
app/notes/[id]/    # note editor page
app/p/[slug]/      # public read-only note page
components/        # NoteList, NoteEditor, ShareToggle, DeleteNoteButton, PublicNoteViewer
```

### Data flow

Server components (dashboard, note editor, public page) fetch data directly via `lib/notes.ts`. Interactive UI (TipTap editor, share toggle, delete button) are Client Components that call the `/api/notes` route handlers.

### Auth pattern

`better-auth` provides session handling. Server-side: call `getSession()` / `getCurrentUser()` in route handlers and server components. Middleware protects `/dashboard` and `/notes/[id]`. All note repository functions take `userId` as first argument and include `user_id = ?` in every SQL query.

### Note content

TipTap documents are stored as `JSON.stringify(editor.getJSON())` in `content_json`. When loading, `JSON.parse` the string and pass as `content` to TipTap. Never use `dangerouslySetInnerHTML` with raw DB content — always render through TipTap's `EditorContent`.

### Public sharing

Toggling `isPublic = true` generates a `public_slug` via `nanoid()` (16+ chars) and sets `is_public = 1`. Disabling sets both back to `NULL` / `0`. The `/p/[slug]` page can resolve directly via a server component using `getNoteByPublicSlug(slug)` without a separate API call.

## Database Schema

Four better-auth tables (`user`, `session`, `account`, `verification`) plus the app's `notes` table:

```sql
CREATE TABLE notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES user(id),
  title TEXT NOT NULL,
  content_json TEXT NOT NULL,
  is_public INTEGER NOT NULL DEFAULT 0,
  public_slug TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_notes_user_id ON notes(user_id);
CREATE INDEX idx_notes_public_slug ON notes(public_slug);
CREATE INDEX idx_notes_is_public ON notes(is_public);
```

## API Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/notes` | required | List user's notes (omit `contentJson`) |
| POST | `/api/notes` | required | Create note (defaults: title="Untitled note") |
| GET | `/api/notes/:id` | required | Get full note including `contentJson` |
| PUT | `/api/notes/:id` | required | Update title/content |
| DELETE | `/api/notes/:id` | required | Hard delete, returns 204 |
| POST | `/api/notes/:id/share` | required | Toggle `isPublic`; body: `{ isPublic: boolean }` |
| GET | `/api/public-notes/:slug` | none | Read-only public access |

All authenticated endpoints return 401 when session is missing, 404 when note not found or not owned by the requesting user.
