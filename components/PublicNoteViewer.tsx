"use client";

import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { Note } from "@/lib/notes";

export default function PublicNoteViewer({ note }: { note: Note }) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: false,
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } })],
    content: JSON.parse(note.contentJson),
    editorProps: {
      attributes: { class: "prose prose-neutral max-w-none outline-none" },
    },
  });

  return (
    <article>
      <h1 className="text-3xl font-bold text-gray-900 mb-8">{note.title}</h1>
      <EditorContent editor={editor} />
    </article>
  );
}
