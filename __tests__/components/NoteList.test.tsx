// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NoteList from "@/components/NoteList";
import type { Note } from "@/lib/notes";

const mockRefresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh }),
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: React.ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const note: Note = {
  id: "note-1",
  userId: "user-1",
  title: "My Note",
  contentJson: "{}",
  isPublic: false,
  publicSlug: null,
  createdAt: "2024-01-01T00:00:00",
  updatedAt: "2024-01-01T00:00:00",
};

beforeEach(() => {
  vi.clearAllMocks();
  global.fetch = vi.fn();
});

describe("NoteList", () => {
  it("shows empty state when no notes", () => {
    render(<NoteList notes={[]} />);
    expect(screen.getByText(/no notes yet/i)).toBeInTheDocument();
  });

  it("renders note cards for each note", () => {
    render(<NoteList notes={[note, { ...note, id: "note-2", title: "Second Note" }]} />);
    expect(screen.getByText("My Note")).toBeInTheDocument();
    expect(screen.getByText("Second Note")).toBeInTheDocument();
  });

  it("renders note link to editor", () => {
    render(<NoteList notes={[note]} />);
    expect(screen.getByRole("link", { name: /my note/i })).toHaveAttribute(
      "href",
      "/notes/note-1"
    );
  });

  it("shows Public badge for public notes", () => {
    render(<NoteList notes={[{ ...note, isPublic: true, publicSlug: "abc" }]} />);
    expect(screen.getByText("• Public")).toBeInTheDocument();
  });

  it("opens delete modal when Delete button is clicked", () => {
    render(<NoteList notes={[note]} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /delete note/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("calls DELETE API and refreshes on confirm delete", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true } as Response);
    render(<NoteList notes={[note]} />);
    fireEvent.click(screen.getByRole("button", { name: /delete note/i }));
    fireEvent.click(screen.getByRole("button", { name: /^delete$/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/notes/note-1", { method: "DELETE" });
      expect(mockRefresh).toHaveBeenCalled();
    });
  });
});
