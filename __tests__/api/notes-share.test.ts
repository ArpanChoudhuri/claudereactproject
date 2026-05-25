import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn().mockResolvedValue(new Headers()) }));
vi.mock("@/lib/auth", () => ({ getSession: vi.fn() }));
vi.mock("@/lib/notes", () => ({ toggleNotePublic: vi.fn() }));

import { getSession } from "@/lib/auth";
import { toggleNotePublic } from "@/lib/notes";
import { POST } from "@/app/api/notes/[id]/share/route";

const mockSession = { user: { id: "user-1" } };
const params = Promise.resolve({ id: "note-1" });

const makeReq = (body: object) =>
  new Request("http://localhost/api/notes/note-1/share", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

beforeEach(() => vi.clearAllMocks());

describe("POST /api/notes/:id/share", () => {
  it("returns 401 when no session", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(null);
    const res = await POST(makeReq({ isPublic: true }), { params });
    expect(res.status).toBe(401);
  });

  it("returns 404 when note not found", async () => {
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(toggleNotePublic).mockReturnValueOnce(null);
    const res = await POST(makeReq({ isPublic: true }), { params });
    expect(res.status).toBe(404);
  });

  it("makes note public and returns updated note", async () => {
    const publicNote = {
      id: "note-1", userId: "user-1", title: "T", contentJson: "{}",
      isPublic: true, publicSlug: "abc", createdAt: "", updatedAt: "",
    };
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(toggleNotePublic).mockReturnValueOnce(publicNote);
    const res = await POST(makeReq({ isPublic: true }), { params });
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.isPublic).toBe(true);
    expect(toggleNotePublic).toHaveBeenCalledWith("user-1", "note-1", true);
  });

  it("makes note private and returns updated note", async () => {
    const privateNote = {
      id: "note-1", userId: "user-1", title: "T", contentJson: "{}",
      isPublic: false, publicSlug: null, createdAt: "", updatedAt: "",
    };
    vi.mocked(getSession).mockResolvedValueOnce(mockSession as any);
    vi.mocked(toggleNotePublic).mockReturnValueOnce(privateNote);
    const res = await POST(makeReq({ isPublic: false }), { params });
    expect(res.status).toBe(200);
    expect((await res.json()).isPublic).toBe(false);
    expect(toggleNotePublic).toHaveBeenCalledWith("user-1", "note-1", false);
  });
});
