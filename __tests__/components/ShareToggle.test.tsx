// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ShareToggle from "@/components/ShareToggle";
import type { Note } from "@/lib/notes";

const privateNote: Note = {
  id: "note-1",
  userId: "user-1",
  title: "Test",
  contentJson: "{}",
  isPublic: false,
  publicSlug: null,
  createdAt: "",
  updatedAt: "",
};

const publicNote: Note = {
  ...privateNote,
  isPublic: true,
  publicSlug: "abc123",
};

beforeEach(() => {
  vi.clearAllMocks();
  global.fetch = vi.fn();
});

describe("ShareToggle", () => {
  it("renders Private state when note is not public", () => {
    render(<ShareToggle note={privateNote} />);
    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(screen.queryByText("Copy link")).not.toBeInTheDocument();
  });

  it("renders Public state with URL and Copy link button", () => {
    render(<ShareToggle note={publicNote} />);
    expect(screen.getByText("Public")).toBeInTheDocument();
    expect(screen.getByText("Copy link")).toBeInTheDocument();
    expect(screen.getByRole("link")).toHaveAttribute(
      "href",
      expect.stringContaining("abc123")
    );
  });

  it("calls share API when toggle is clicked", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => publicNote,
    } as Response);

    render(<ShareToggle note={privateNote} />);
    fireEvent.click(screen.getByRole("switch"));

    await waitFor(() => {
      expect(fetch).toHaveBeenCalledWith(
        "/api/notes/note-1/share",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ isPublic: true }),
        })
      );
    });
  });

  it("updates to Public state after successful toggle", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({
      ok: true,
      json: async () => publicNote,
    } as Response);

    render(<ShareToggle note={privateNote} />);
    fireEvent.click(screen.getByRole("switch"));

    await waitFor(() => {
      expect(screen.getByText("Public")).toBeInTheDocument();
    });
  });

  it("shows error message when API call fails", async () => {
    vi.mocked(fetch).mockResolvedValueOnce({ ok: false } as Response);

    render(<ShareToggle note={privateNote} />);
    fireEvent.click(screen.getByRole("switch"));

    await waitFor(() => {
      expect(screen.getByText("Failed to update sharing settings")).toBeInTheDocument();
    });
  });
});
