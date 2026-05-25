import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/db", () => ({
  query: vi.fn(),
  get: vi.fn(),
  run: vi.fn(),
}));

vi.mock("nanoid", () => ({
  nanoid: vi.fn(() => "test-id"),
}));

import { query, get, run } from "@/lib/db";
import { nanoid } from "nanoid";
import {
  createNote,
  getNotesByUserId,
  getNoteById,
  updateNote,
  deleteNote,
  toggleNotePublic,
  getNoteByPublicSlug,
} from "@/lib/notes";

const mockRow = {
  id: "note-1",
  user_id: "user-1",
  title: "Test Note",
  content_json: '{"type":"doc","content":[]}',
  is_public: 0,
  public_slug: null,
  created_at: "2024-01-01T00:00:00",
  updated_at: "2024-01-01T00:00:00",
};

const mockNote = {
  id: "note-1",
  userId: "user-1",
  title: "Test Note",
  contentJson: '{"type":"doc","content":[]}',
  isPublic: false,
  publicSlug: null,
  createdAt: "2024-01-01T00:00:00",
  updatedAt: "2024-01-01T00:00:00",
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("createNote", () => {
  it("creates note with default title and empty content", () => {
    vi.mocked(get).mockReturnValueOnce(mockRow);
    const note = createNote("user-1");
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO notes"),
      ["test-id", "user-1", "Untitled note", expect.stringContaining('"type":"doc"')]
    );
    expect(note).toEqual(mockNote);
  });

  it("creates note with custom title and content", () => {
    const customRow = { ...mockRow, title: "Custom", content_json: '{"type":"doc"}' };
    vi.mocked(get).mockReturnValueOnce(customRow);
    const note = createNote("user-1", { title: "Custom", contentJson: '{"type":"doc"}' });
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("INSERT INTO notes"),
      ["test-id", "user-1", "Custom", '{"type":"doc"}']
    );
    expect(note.title).toBe("Custom");
  });

  it("uses default title when title is empty string", () => {
    vi.mocked(get).mockReturnValueOnce(mockRow);
    createNote("user-1", { title: "   " });
    expect(run).toHaveBeenCalledWith(
      expect.anything(),
      expect.arrayContaining(["Untitled note"])
    );
  });

  it("throws if row not found after insert", () => {
    vi.mocked(get).mockReturnValueOnce(undefined);
    expect(() => createNote("user-1")).toThrow("Note creation failed");
  });
});

describe("getNotesByUserId", () => {
  it("returns mapped notes for user", () => {
    vi.mocked(query).mockReturnValueOnce([mockRow]);
    const notes = getNotesByUserId("user-1");
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("WHERE user_id = ?"),
      ["user-1"]
    );
    expect(notes).toEqual([mockNote]);
  });

  it("returns empty array when user has no notes", () => {
    vi.mocked(query).mockReturnValueOnce([]);
    const notes = getNotesByUserId("user-1");
    expect(notes).toEqual([]);
  });
});

describe("getNoteById", () => {
  it("returns note when found", () => {
    vi.mocked(get).mockReturnValueOnce(mockRow);
    const note = getNoteById("user-1", "note-1");
    expect(get).toHaveBeenCalledWith(
      expect.stringContaining("WHERE id = ?"),
      ["note-1", "user-1"]
    );
    expect(note).toEqual(mockNote);
  });

  it("returns null when not found", () => {
    vi.mocked(get).mockReturnValueOnce(undefined);
    const note = getNoteById("user-1", "missing");
    expect(note).toBeNull();
  });
});

describe("updateNote", () => {
  it("returns null when note not found", () => {
    vi.mocked(get).mockReturnValueOnce(undefined);
    const result = updateNote("user-1", "missing", { title: "New" });
    expect(result).toBeNull();
    expect(run).not.toHaveBeenCalled();
  });

  it("updates and returns updated note", () => {
    const updatedRow = { ...mockRow, title: "Updated" };
    vi.mocked(get)
      .mockReturnValueOnce(mockRow)   // getNoteById check
      .mockReturnValueOnce(updatedRow); // getNoteById after update
    const result = updateNote("user-1", "note-1", { title: "Updated" });
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("UPDATE notes"),
      expect.arrayContaining(["Updated"])
    );
    expect(result?.title).toBe("Updated");
  });

  it("preserves existing title when not provided", () => {
    vi.mocked(get)
      .mockReturnValueOnce(mockRow)
      .mockReturnValueOnce(mockRow);
    updateNote("user-1", "note-1", {});
    expect(run).toHaveBeenCalledWith(
      expect.anything(),
      expect.arrayContaining(["Test Note"])
    );
  });
});

describe("deleteNote", () => {
  it("returns false when note not found", () => {
    vi.mocked(get).mockReturnValueOnce(undefined);
    const result = deleteNote("user-1", "missing");
    expect(result).toBe(false);
    expect(run).not.toHaveBeenCalled();
  });

  it("deletes note and returns true", () => {
    vi.mocked(get).mockReturnValueOnce(mockRow);
    const result = deleteNote("user-1", "note-1");
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("DELETE FROM notes"),
      ["note-1", "user-1"]
    );
    expect(result).toBe(true);
  });
});

describe("toggleNotePublic", () => {
  it("makes note public and generates slug", () => {
    vi.mocked(nanoid).mockReturnValueOnce("slug-16-chars");
    vi.mocked(get).mockReturnValueOnce({ ...mockRow, is_public: 1, public_slug: "slug-16-chars" });
    const result = toggleNotePublic("user-1", "note-1", true);
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("is_public = 1"),
      expect.arrayContaining(["slug-16-chars", "note-1", "user-1"])
    );
    expect(result?.isPublic).toBe(true);
    expect(result?.publicSlug).toBe("slug-16-chars");
  });

  it("makes note private and clears slug", () => {
    vi.mocked(get).mockReturnValueOnce({ ...mockRow, is_public: 0, public_slug: null });
    const result = toggleNotePublic("user-1", "note-1", false);
    expect(run).toHaveBeenCalledWith(
      expect.stringContaining("is_public = 0"),
      expect.arrayContaining(["note-1", "user-1"])
    );
    expect(result?.isPublic).toBe(false);
    expect(result?.publicSlug).toBeNull();
  });
});

describe("getNoteByPublicSlug", () => {
  it("returns note when found", () => {
    const publicRow = { ...mockRow, is_public: 1, public_slug: "abc123" };
    vi.mocked(get).mockReturnValueOnce(publicRow);
    const result = getNoteByPublicSlug("abc123");
    expect(get).toHaveBeenCalledWith(
      expect.stringContaining("public_slug = ?"),
      ["abc123"]
    );
    expect(result?.publicSlug).toBe("abc123");
  });

  it("returns null when not found", () => {
    vi.mocked(get).mockReturnValueOnce(undefined);
    const result = getNoteByPublicSlug("nonexistent");
    expect(result).toBeNull();
  });
});
