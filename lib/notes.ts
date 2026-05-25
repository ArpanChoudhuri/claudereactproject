import { nanoid } from "nanoid";
import { get, query, run } from "./db";

export type Note = {
  id: string;
  userId: string;
  title: string;
  contentJson: string;
  isPublic: boolean;
  publicSlug: string | null;
  createdAt: string;
  updatedAt: string;
};

type NoteRow = {
  id: string;
  user_id: string;
  title: string;
  content_json: string;
  is_public: number;
  public_slug: string | null;
  created_at: string;
  updated_at: string;
};

function toNote(row: NoteRow): Note {
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    contentJson: row.content_json,
    isPublic: row.is_public === 1,
    publicSlug: row.public_slug,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const EMPTY_DOC = JSON.stringify({ type: "doc", content: [] });

export function createNote(
  userId: string,
  data?: { title?: string; contentJson?: string }
): Note {
  const id = nanoid();
  const title = data?.title?.trim() || "Untitled note";
  const contentJson = data?.contentJson || EMPTY_DOC;

  run(
    `INSERT INTO notes (id, user_id, title, content_json)
     VALUES (?, ?, ?, ?)`,
    [id, userId, title, contentJson]
  );

  const row = get<NoteRow>("SELECT * FROM notes WHERE id = ?", [id]);
  if (!row) throw new Error("Note creation failed");
  return toNote(row);
}

export function getNotesByUserId(userId: string): Note[] {
  return query<NoteRow>(
    "SELECT * FROM notes WHERE user_id = ? ORDER BY updated_at DESC",
    [userId]
  ).map(toNote);
}

export function getNoteById(userId: string, id: string): Note | null {
  const row = get<NoteRow>(
    "SELECT * FROM notes WHERE id = ? AND user_id = ?",
    [id, userId]
  );
  return row ? toNote(row) : null;
}

export function updateNote(
  userId: string,
  id: string,
  data: { title?: string; contentJson?: string }
): Note | null {
  const note = getNoteById(userId, id);
  if (!note) return null;

  const title = data.title?.trim() || note.title;
  const contentJson = data.contentJson ?? note.contentJson;

  run(
    `UPDATE notes SET title = ?, content_json = ?, updated_at = datetime('now')
     WHERE id = ? AND user_id = ?`,
    [title, contentJson, id, userId]
  );
  return getNoteById(userId, id);
}

export function deleteNote(userId: string, id: string): boolean {
  const note = getNoteById(userId, id);
  if (!note) return false;
  run("DELETE FROM notes WHERE id = ? AND user_id = ?", [id, userId]);
  return true;
}

export function toggleNotePublic(
  userId: string,
  id: string,
  isPublic: boolean
): Note | null {
  if (isPublic) {
    run(
      `UPDATE notes SET is_public = 1, public_slug = ?, updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`,
      [nanoid(16), id, userId]
    );
  } else {
    run(
      `UPDATE notes SET is_public = 0, public_slug = NULL, updated_at = datetime('now')
       WHERE id = ? AND user_id = ?`,
      [id, userId]
    );
  }
  return getNoteById(userId, id);
}

export function getNoteByPublicSlug(slug: string): Note | null {
  const row = get<NoteRow>(
    "SELECT * FROM notes WHERE public_slug = ? AND is_public = 1",
    [slug]
  );
  return row ? toNote(row) : null;
}
