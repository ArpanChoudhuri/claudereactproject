import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn().mockResolvedValue(new Headers()) }));
vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/notes", () => ({
  getNotesByUserId: vi.fn(),
  createNote: vi.fn(),
}));

import { getSession } from "@/lib/auth";
import { getNotesByUserId, createNote } from "@/lib/notes";
import { GET, POST } from "@/app/api/notes/route";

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

beforeEach(() => vi.clearAllMocks());

describe("GET /api/notes", () => {
  it("returns 401 when no session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null);
    const res = await GET();
    expect(res.status).toBe(401);
  });

  it("returns notes for authenticated user", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(getNotesByUserId).mockReturnValueOnce([mockNote]);
    const res = await GET();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body).toEqual([mockNote]);
    expect(getNotesByUserId).toHaveBeenCalledWith("user-1");
  });
});

describe("POST /api/notes", () => {
  it("returns 401 when no session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null);
    const req = new Request("http://localhost/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("creates and returns note with 201", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(createNote).mockReturnValueOnce(mockNote);
    const req = new Request("http://localhost/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New Note" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body).toEqual(mockNote);
    expect(createNote).toHaveBeenCalledWith("user-1", { title: "New Note" });
  });

  it("creates note with no body fields (defaults)", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(createNote).mockReturnValueOnce(mockNote);
    const req = new Request("http://localhost/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
  });
});
