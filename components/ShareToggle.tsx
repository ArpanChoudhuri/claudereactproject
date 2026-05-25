"use client";

import { useState } from "react";
import type { Note } from "@/lib/notes";

export default function ShareToggle({ note: initial }: { note: Note }) {
  const [note, setNote] = useState(initial);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function toggle() {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/notes/${note.id}/share`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPublic: !note.isPublic }),
    });
    if (!res.ok) {
      setError("Failed to update sharing settings");
      setLoading(false);
      return;
    }
    setNote(await res.json());
    setLoading(false);
  }

  async function copyLink(url: string) {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const shareUrl = note.publicSlug
    ? `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/p/${note.publicSlug}`
    : null;

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-3">
        <button
          onClick={toggle}
          disabled={loading}
          role="switch"
          aria-checked={note.isPublic}
          aria-label="Make note public"
          className={[
            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors disabled:opacity-50",
            note.isPublic ? "bg-blue-600" : "bg-gray-200",
          ].join(" ")}
        >
          <span
            className={[
              "inline-block h-4 w-4 rounded-full bg-white shadow transition-transform",
              note.isPublic ? "translate-x-6" : "translate-x-1",
            ].join(" ")}
          />
        </button>
        <span className="text-sm text-gray-600">{note.isPublic ? "Public" : "Private"}</span>
        {note.isPublic && shareUrl && (
          <>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:underline font-mono break-all"
            >
              {shareUrl}
            </a>
            <button
              onClick={() => copyLink(shareUrl)}
              className="text-xs text-gray-500 hover:text-gray-800 border border-gray-200 rounded px-2 py-0.5 transition-colors whitespace-nowrap"
            >
              {copied ? "Copied!" : "Copy link"}
            </button>
          </>
        )}
      </div>
      {error && <p className="text-xs text-red-500">{error}</p>}
    </div>
  );
}
