import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn().mockResolvedValue(new Headers()) }));
vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/notes", () => ({
  getNoteById: vi.fn(),
  updateNote: vi.fn(),
  deleteNote: vi.fn(),
}));

import { getSession } from "@/lib/auth";
import { getNoteById, updateNote, deleteNote } from "@/lib/notes";
import { GET, PUT, DELETE } from "@/app/api/notes/[id]/route";

const mockSession = { user: { id: "user-1" } };
const mockNote = {
  id: "note-1",
  userId: "user-1",
  title: "Test",
  contentJson: "{}",
  isPublic: false,
  publicSlug: null,
  createdAt: "",
  updatedAt: "",
};
const params = Promise.resolve({ id: "note-1" });

beforeEach(() => vi.clearAllMocks());

describe("GET /api/notes/:id", () => {
  it("returns 401 when no session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null);
    const res = await GET(new Request("http://localhost/api/notes/note-1"), { params });
    expect(res.status).toBe(401);
  });

  it("returns 404 when note not found", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(getNoteById).mockReturnValueOnce(null);
    const res = await GET(new Request("http://localhost/api/notes/note-1"), { params });
    expect(res.status).toBe(404);
  });

  it("returns note with 200", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(getNoteById).mockReturnValueOnce(mockNote);
    const res = await GET(new Request("http://localhost/api/notes/note-1"), { params });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(mockNote);
  });
});

describe("PUT /api/notes/:id", () => {
  const makeReq = (body: object) =>
    new Request("http://localhost/api/notes/note-1", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

  it("returns 401 when no session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null);
    const res = await PUT(makeReq({ title: "x" }), { params });
    expect(res.status).toBe(401);
  });

  it("returns 404 when note not found", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(updateNote).mockReturnValueOnce(null);
    const res = await PUT(makeReq({ title: "New" }), { params });
    expect(res.status).toBe(404);
  });

  it("returns updated note with 200", async () => {
    const updated = { ...mockNote, title: "Updated" };
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(updateNote).mockReturnValueOnce(updated);
    const res = await PUT(makeReq({ title: "Updated" }), { params });
    expect(res.status).toBe(200);
    expect((await res.json()).title).toBe("Updated");
    expect(updateNote).toHaveBeenCalledWith("user-1", "note-1", { title: "Updated" });
  });
});

describe("DELETE /api/notes/:id", () => {
  it("returns 401 when no session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null);
    const res = await DELETE(new Request("http://localhost"), { params });
    expect(res.status).toBe(401);
  });

  it("returns 404 when note not found", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(deleteNote).mockReturnValueOnce(false);
    const res = await DELETE(new Request("http://localhost"), { params });
    expect(res.status).toBe(404);
  });

  it("returns 204 on successful delete", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(deleteNote).mockReturnValueOnce(true);
    const res = await DELETE(new Request("http://localhost"), { params });
    expect(res.status).toBe(204);
    expect(res.body).toBeNull();
  });
});
