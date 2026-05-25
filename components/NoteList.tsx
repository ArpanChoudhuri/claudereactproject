"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Note } from "@/lib/notes";
import ConfirmDeleteModal from "./ConfirmDeleteModal";

function NoteCard({ note }: { note: Note }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    await fetch(`/api/notes/${note.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <>
      <div className="group flex items-center justify-between rounded-lg border border-gray-200 bg-white px-4 py-3 hover:border-gray-300 hover:shadow-sm transition-all">
        <Link href={`/notes/${note.id}`} className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-900 truncate">{note.title}</p>
          <p className="text-xs text-gray-400 mt-0.5">
            {new Date(note.updatedAt).toLocaleDateString()}
            {note.isPublic && <span className="ml-2 text-blue-500">• Public</span>}
          </p>
        </Link>
        <button
          onClick={() => setOpen(true)}
          className="ml-4 text-xs text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
          aria-label="Delete note"
        >
          Delete
        </button>
      </div>
      <ConfirmDeleteModal
        open={open}
        onConfirm={handleConfirm}
        onCancel={() => setOpen(false)}
        loading={loading}
      />
    </>
  );
}

export default function NoteList({ notes }: { notes: Note[] }) {
  if (notes.length === 0) {
    return <p className="text-sm text-gray-400">No notes yet. Create your first one!</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      {notes.map((note) => (
        <NoteCard key={note.id} note={note} />
      ))}
    </div>
  );
}
