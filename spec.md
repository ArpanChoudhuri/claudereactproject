# Technical Specification – Note Taking Web App

## 1. Overview

A web application where authenticated users can create, view, edit, delete, and publicly share rich-text notes. Notes are created with TipTap, stored as JSON in a SQLite database, and rendered in the browser with formatting.

### Core Features

- User authentication (sign up, login, logout) via better-auth
- Authenticated note management (CRUD)
- Rich text editor using TipTap with:
  - Bold, Italic
  - Heading levels (H1–H3) + normal text
  - Inline code + code blocks
  - Bullet lists
  - Horizontal rules
- Public sharing of notes via a public URL (toggle on/off)

### Tech Stack

- Next.js (App Router) + Bun runtime
- TypeScript
- TailwindCSS
- SQLite via Bun's native SQLite client (raw SQL, no ORM)

---

## 2. Architecture

### 2.1 High-Level Architecture

- **Frontend & Backend:** Next.js (App Router)
  - Server components for data fetching
  - Client components for TipTap editor and interactive UI
  - Route Handlers (`app/api/.../route.ts`) for JSON APIs
- **Runtime:** Bun (for dev & production)
- **Database:** Single SQLite file (`data/app.db`) accessed via Bun's SQLite client
- **Auth:** better-auth integrated into Next.js (middleware + server helpers)

### 2.2 Application Layers

**Presentation layer**

- Next.js pages and components
- TailwindCSS for styling
- TipTap editor component

**API layer**

- REST-like JSON endpoints for notes CRUD & sharing

**Data access layer**

- Raw SQL queries executed via Bun's SQLite client
- A small helper module for DB access

---

## 3. Functional Requirements

### 3.1 Authentication

Users can:

- Register (email + password, minimum validation)
- Log in / log out

Authentication state is accessible on the server (for SSR) and on the client (for protected UI).

Unauthenticated users:

- Can access public shared note URLs (read-only)
- Cannot access the dashboard or personal notes

### 3.2 Notes Management (Authenticated)

**Create a new note:**

- Default title: `"Untitled note"`
- Default empty TipTap document

**View a list of own notes:**

- Show title, last updated timestamp, and shared status

**View a single note:**

- Load editor with the stored TipTap JSON document

**Update note:**

- Change title
- Change content (TipTap JSON)
- Auto-update `updated_at`

**Delete note:**

- Hard delete

### 3.3 Note Sharing

Users can toggle note "public sharing":

**When enabled:**

- Note gets a unique public slug (e.g. `abcdef1234567890`)
- Accessible via `/p/{slug}` for anonymous users

**When disabled:**

- Public URL returns 404 / "Note not found"

**Public page rendering:**

- Reads note from DB by `public_slug`
- Shows title and content in read-only mode
- No editing UI or owner information exposed

---

## 4. Non-Functional Requirements

| Concern | Requirement |
|---------|-------------|
| Performance | Notes list & note view load under ~300 ms for typical DB sizes |
| Security | All note operations scoped to authenticated user's `user_id`; public notes are read-only with no leaked private data |
| Reliability | Graceful handling of DB errors |
| Maintainability | Type-safe APIs and DB types; modularised DB and auth helpers |
| UX | Simple, minimal UI with a keyboard-friendly editor |

---

## 5. Data Model & Database Schema (SQLite)

### 5.1 Tables

#### better-auth Core Tables

better-auth manages these tables automatically. Field names use camelCase as required by the library.

##### `user`

```sql
CREATE TABLE user (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  emailVerified INTEGER NOT NULL DEFAULT 0,
  image         TEXT,
  createdAt     TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt     TEXT NOT NULL DEFAULT (datetime('now'))
);
```

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT | Primary key |
| `name` | TEXT | Display name |
| `email` | TEXT | Unique; used for login |
| `emailVerified` | INTEGER | `0` or `1` (boolean) |
| `image` | TEXT | Avatar URL; optional |
| `createdAt` | TEXT | ISO timestamp |
| `updatedAt` | TEXT | ISO timestamp |

##### `session`

```sql
CREATE TABLE session (
  id          TEXT PRIMARY KEY,
  userId      TEXT NOT NULL,
  token       TEXT NOT NULL UNIQUE,
  expiresAt   TEXT NOT NULL,
  ipAddress   TEXT,
  userAgent   TEXT,
  createdAt   TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt   TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
);
```

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT | Primary key |
| `userId` | TEXT | FK → `user.id` (cascade delete) |
| `token` | TEXT | Unique session token |
| `expiresAt` | TEXT | ISO timestamp |
| `ipAddress` | TEXT | Optional |
| `userAgent` | TEXT | Optional |
| `createdAt` | TEXT | ISO timestamp |
| `updatedAt` | TEXT | ISO timestamp |

##### `account`

```sql
CREATE TABLE account (
  id                    TEXT PRIMARY KEY,
  userId                TEXT NOT NULL,
  accountId             TEXT NOT NULL,
  providerId            TEXT NOT NULL,
  accessToken           TEXT,
  refreshToken          TEXT,
  accessTokenExpiresAt  TEXT,
  refreshTokenExpiresAt TEXT,
  scope                 TEXT,
  idToken               TEXT,
  password              TEXT,
  createdAt             TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt             TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (userId) REFERENCES user(id) ON DELETE CASCADE
);
```

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT | Primary key |
| `userId` | TEXT | FK → `user.id` (cascade delete) |
| `accountId` | TEXT | Provider-assigned ID; equals `userId` for credential accounts |
| `providerId` | TEXT | e.g. `"credential"`, `"google"` |
| `accessToken` | TEXT | Optional |
| `refreshToken` | TEXT | Optional |
| `accessTokenExpiresAt` | TEXT | Optional |
| `refreshTokenExpiresAt` | TEXT | Optional |
| `scope` | TEXT | Optional |
| `idToken` | TEXT | Optional |
| `password` | TEXT | Hashed; used for email/password auth |
| `createdAt` | TEXT | ISO timestamp |
| `updatedAt` | TEXT | ISO timestamp |

##### `verification`

```sql
CREATE TABLE verification (
  id         TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value      TEXT NOT NULL,
  expiresAt  TEXT NOT NULL,
  createdAt  TEXT NOT NULL DEFAULT (datetime('now')),
  updatedAt  TEXT NOT NULL DEFAULT (datetime('now'))
);
```

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT | Primary key |
| `identifier` | TEXT | Verification request identifier |
| `value` | TEXT | Value to verify |
| `expiresAt` | TEXT | ISO timestamp |
| `createdAt` | TEXT | ISO timestamp |
| `updatedAt` | TEXT | ISO timestamp |

#### `notes`

Application-owned table using snake_case conventions.

```sql
CREATE TABLE notes (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL,
  title        TEXT NOT NULL,
  content_json TEXT NOT NULL,
  is_public    INTEGER NOT NULL DEFAULT 0,
  public_slug  TEXT UNIQUE,
  created_at   TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES user(id)
);
```

| Field | Type | Notes |
|-------|------|-------|
| `id` | TEXT | Primary key |
| `user_id` | TEXT | FK → `user.id` |
| `title` | TEXT | Note title |
| `content_json` | TEXT | Stringified TipTap JSON document |
| `is_public` | INTEGER | `0` or `1` |
| `public_slug` | TEXT | Unique; `NULL` when not shared |
| `created_at` | TEXT | ISO timestamp |
| `updated_at` | TEXT | ISO timestamp |

### 5.2 Indexes

```sql
CREATE INDEX idx_notes_user_id    ON notes(user_id);
CREATE INDEX idx_notes_public_slug ON notes(public_slug);
CREATE INDEX idx_notes_is_public  ON notes(is_public);
```

---

## 6. Backend: DB & API Layer

### 6.1 Database Access Module

#### `lib/db.ts`

Initialise the Bun SQLite client with the DB file (`data/app.db`) and export a singleton connection with typed utility wrappers:

```typescript
getDb(): Database
query<T>(sql: string, params?: unknown[]): T[]
get<T>(sql: string, params?: unknown[]): T | undefined
run(sql: string, params?: unknown[]): void
```

### 6.2 Note Repository

#### `lib/notes.ts`

##### Types

```typescript
export type Note = {
  id: string;
  userId: string;
  title: string;
  contentJson: string; // stringified TipTap JSON document
  isPublic: boolean;
  publicSlug: string | null;
  createdAt: string;
  updatedAt: string;
};
```

##### Functions

```typescript
createNote(userId: string, data: { title?: string; contentJson?: string }): Promise<Note>
getNoteById(userId: string, noteId: string): Promise<Note | null>
getNotesByUser(userId: string): Promise<Note[]>
updateNote(userId: string, noteId: string, data: Partial<{ title: string; contentJson: string }>): Promise<Note | null>
deleteNote(userId: string, noteId: string): Promise<void>
setNotePublic(userId: string, noteId: string, isPublic: boolean): Promise<Note | null>
getNoteByPublicSlug(slug: string): Promise<Note | null>
```

Every function that operates in an authenticated context includes `user_id = ?` in its SQL to prevent cross-user access.

---

## 7. API Design (Next.js Route Handlers)

Base path: `/api/notes`

### 7.1 Authentication

All `/api/notes` handlers (except the public read endpoint) must:

1. Verify the session via `getSession()` / `getCurrentUser()`
2. Return `401 Unauthorized` if the session is missing or invalid

### 7.2 Endpoints

#### `GET /api/notes`

List notes for the current user. `contentJson` may be omitted for performance.

**Response 200:**

```json
[
  {
    "id": "note-id",
    "title": "My Note",
    "isPublic": true,
    "updatedAt": "2025-01-01T12:00:00Z"
  }
]
```

---

#### `POST /api/notes`

Create a new note.

**Request body:**

```json
{
  "title": "Optional title",
  "contentJson": { "type": "doc", "content": [] }
}
```

Defaults: title → `"Untitled note"`, `contentJson` → empty TipTap document.

**Response 201:** Created note (or minimal subset)

---

#### `GET /api/notes/:id`

Get a single note owned by the current user.

| Status | Condition |
|--------|-----------|
| 200 | Full note including `contentJson` |
| 404 | Not found or not owned by the user |

---

#### `PUT /api/notes/:id`

Update note title and/or content.

**Request body:**

```json
{
  "title": "New title",
  "contentJson": { "type": "doc", "content": [] }
}
```

| Status | Condition |
|--------|-----------|
| 200 | Updated note |
| 404 | Not found |

---

#### `DELETE /api/notes/:id`

Hard-delete a note.

| Status | Condition |
|--------|-----------|
| 204 | Success |
| 404 | Not found |

---

#### `POST /api/notes/:id/share`

Toggle public sharing.

**Request body:**

```json
{ "isPublic": true }
```

**Behaviour:**

- `isPublic: true` with no existing `public_slug` → generate a new slug via `nanoid()` (16+ chars)
- `isPublic: false` → set `is_public = 0` and `public_slug = NULL`

**Response 200:**

```json
{
  "id": "note-id",
  "isPublic": true,
  "publicSlug": "abcdef1234567890"
}
```

### 7.3 Public Endpoint

#### `GET /api/public-notes/:slug`

Read-only; no authentication required.

**Response 200:**

```json
{
  "title": "Public note",
  "contentJson": { "type": "doc", "content": [] }
}
```

| Status | Condition |
|--------|-----------|
| 200 | Note found and `is_public = 1` |
| 404 | Slug not found or `is_public = 0` |

> Alternatively, skip this endpoint and resolve the note directly in the `/p/[slug]` server component via `getNoteByPublicSlug(slug)`.

---

## 8. Frontend – Pages & Components

### 8.1 Routes

| Route | Auth required | Description |
|-------|:---:|-------------|
| `/` | No | Landing page with login/sign-up CTA |
| `/dashboard` | Yes | Note list + "Create note" button |
| `/notes/[id]` | Yes | Note editor with title field, share toggle, and delete button |
| `/p/[slug]` | No | Public read-only note view |

### 8.2 Layout & Navigation

- **`app/layout.tsx`** – global layout: header with app name, login/logout, account links
- **`app/(auth)/login`** and **`app/(auth)/register`** – auth pages (if better-auth doesn't supply its own UI)

### 8.3 Components

#### `components/NoteList.tsx`

Props: `notes: { id, title, updatedAt, isPublic }[]`

Renders a list of notes with links to `/notes/[id]`.

#### `components/NoteEditor.tsx`

TipTap-based rich text editor. Controlled via an `onChange` callback; the parent manages state and debounced API calls.

#### `components/ShareToggle.tsx`

Toggle switch for `isPublic`. Shows the full public URL when sharing is enabled.

#### `components/DeleteNoteButton.tsx`

Prompts for confirmation, then calls `DELETE /api/notes/:id` and redirects to `/dashboard`.

#### `components/PublicNoteViewer.tsx`

Renders TipTap content in read-only mode using `<EditorContent>` with `editable: false`.

---

## 9. TipTap Integration

### 9.1 Extensions

```typescript
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Code from '@tiptap/extension-code';
import CodeBlock from '@tiptap/extension-code-block';

const editor = useEditor({
  extensions: [
    StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
    Code,
    CodeBlock,
  ],
  content: initialContentJson,
  onUpdate: ({ editor }) => {
    onChange(editor.getJSON());
  },
});
```

Content is stored as `JSON.stringify(editor.getJSON())` and loaded back with `JSON.parse`.

### 9.2 Toolbar

| Button | TipTap command |
|--------|----------------|
| Bold | `toggleBold()` |
| Italic | `toggleItalic()` |
| H1 / H2 / H3 | `toggleHeading({ level })` |
| Paragraph | `setParagraph()` |
| Bullet list | `toggleBulletList()` |
| Inline code | `toggleCode()` |
| Code block | `toggleCodeBlock()` |
| Horizontal rule | `setHorizontalRule()` |

Each button calls `editor.chain().focus().<command>().run()`.

---

## 10. Styling (TailwindCSS)

- Configured in `tailwind.config.ts`
- Minimal design: neutral background, card-like note containers, utility classes throughout
- Use `@tailwindcss/typography` (`prose` classes) for read-only content rendering

---

## 11. Security Considerations

| Concern | Mitigation |
|---------|------------|
| Auth enforcement | `/dashboard` and `/notes/[id]` check session server-side; all API routes verify session and extract `userId` |
| Authorization | Every authenticated note query filters by `user_id = ?` |
| Slug guessing | Public slugs are 16+ random characters via `nanoid()` |
| XSS | Content stored and rendered as TipTap JSON; no `dangerouslySetInnerHTML` with unsanitised data |
| Rate limiting | Optional per-IP or per-user limiting on public API routes |

---

## 12. Development Workflow

1. Initialise Next.js app with Bun & TypeScript
2. Set up TailwindCSS
3. Integrate better-auth and configure session handling
4. Create SQLite schema (`scripts/init-db.ts` or a `.sql` file run at startup)
5. Build DB helpers (`lib/db.ts`) and note repository (`lib/notes.ts`)
6. Implement `/api/notes` endpoints and the sharing toggle
7. Build the dashboard and note editor pages
8. Integrate the TipTap editor and toolbar
9. Implement the public note page `/p/[slug]`
10. Add polish: loading states, toast notifications, error boundaries
