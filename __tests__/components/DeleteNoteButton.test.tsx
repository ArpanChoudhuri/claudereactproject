// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import DeleteNoteButton from "@/components/DeleteNoteButton";

const mockPush = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: vi.fn() }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  global.fetch = vi.fn();
});

describe("DeleteNoteButton", () => {
  it("renders Delete button", () => {
    render(<DeleteNoteButton noteId="note-1" />);
    expect(screen.getByRole("button", { name: /delete/i })).toBeInTheDocument();
  });

  it("opens confirmation modal on click", () => {
    render(<DeleteNoteButton noteId="note-1" />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /delete/i }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/cannot be undone/i)).toBeInTheDocument();
  });

  it("closes modal on Cancel without calling fetch", () => {
    render(<DeleteNoteButton noteId="note-1" />);
    fireEvent.click(screen.getByRole("button", { name: /delete/i }));
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("calls DELETE API and navigates to dashboard on confirm", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: true } as Response);

    render(<DeleteNoteButton noteId="note-1" />);
    fireEvent.click(screen.getByRole("button", { name: /delete/i }));
    fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /delete/i }));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith("/api/notes/note-1", { method: "DELETE" });
      expect(mockPush).toHaveBeenCalledWith("/dashboard");
    });
  });
});
