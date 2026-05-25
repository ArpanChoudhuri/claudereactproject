// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import NoteEditor from "@/components/NoteEditor";
import type { Note } from "@/lib/notes";

// Mock TipTap — too DOM-heavy to run in tests
vi.mock("@tiptap/react", () => ({
  useEditor: vi.fn(() => ({
    getJSON: () => ({ type: "doc", content: [] }),
    commands: {},
    isActive: () => false,
    chain: () => ({ focus: () => ({ run: vi.fn() }) }),
  })),
  EditorContent: () => <div data-testid="editor-content" />,
}));

vi.mock("@/components/EditorToolbar", () => ({
  default: () => <div data-testid="editor-toolbar" />,
}));

vi.mock("@/components/ShareToggle", () => ({
  default: () => <div data-testid="share-toggle" />,
}));

vi.mock("@/components/DeleteNoteButton", () => ({
  default: ({ noteId }: { noteId: string }) => (
    <button data-testid="delete-button" data-note-id={noteId}>Delete</button>
  ),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const note: Note = {
  id: "note-1",
  userId: "user-1",
  title: "Original Title",
  contentJson: '{"type":"doc","content":[]}',
  isPublic: false,
  publicSlug: null,
  createdAt: "",
  updatedAt: "",
};

beforeEach(() => {
  vi.clearAllMocks();
  global.fetch = vi.fn();
});

describe("NoteEditor", () => {
  it("renders title input with note title", () => {
    render(<NoteEditor note={note} />);
    expect(screen.getByDisplayValue("Original Title")).toBeInTheDocument();
  });

  it("renders Saved status initially", () => {
    render(<NoteEditor note={note} />);
    expect(screen.getByText("Saved")).toBeInTheDocument();
  });

  it("renders editor content and toolbar via mocked components", () => {
    render(<NoteEditor note={note} />);
    expect(screen.getByTestId("editor-content")).toBeInTheDocument();
    expect(screen.getByTestId("editor-toolbar")).toBeInTheDocument();
    expect(screen.getByTestId("share-toggle")).toBeInTheDocument();
    expect(screen.getByTestId("delete-button")).toBeInTheDocument();
  });

  it("shows Unsaved when title changes, then Saved after successful save", async () => {
    const updatedNote = { ...note, title: "New Title" };
    vi.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => updatedNote,
    } as Response);

    render(<NoteEditor note={note} />);
    fireEvent.change(screen.getByDisplayValue("Original Title"), {
      target: { value: "New Title" },
    });

    expect(screen.getByText("Unsaved")).toBeInTheDocument();

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/notes/note-1",
        expect.objectContaining({ method: "PUT" })
      );
      expect(screen.getByText("Saved")).toBeInTheDocument();
    }, { timeout: 3000 });
  }, 5000);

  it("stays Unsaved when save API returns error (regression for save bug)", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false } as Response);

    render(<NoteEditor note={note} />);
    fireEvent.change(screen.getByDisplayValue("Original Title"), {
      target: { value: "Any" },
    });

    await waitFor(() => {
      expect(fetch).toHaveBeenCalled();
    }, { timeout: 3000 });

    expect(screen.getByText("Unsaved")).toBeInTheDocument();
  }, 5000);
});
