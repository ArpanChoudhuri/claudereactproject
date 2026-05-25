"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmDeleteModal from "./ConfirmDeleteModal";

export default function DeleteNoteButton({ noteId }: { noteId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    await fetch(`/api/notes/${noteId}`, { method: "DELETE" });
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-sm font-medium px-4 py-2 transition-colors"
      >
        Delete
      </button>
      <ConfirmDeleteModal
        open={open}
        onConfirm={handleConfirm}
        onCancel={() => setOpen(false)}
        loading={loading}
      />
    </>
  );
}
