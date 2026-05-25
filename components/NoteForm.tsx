"use client";

import { useRef } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { createNoteAction } from "@/app/notes/new/actions";
import EditorToolbar from "./EditorToolbar";

const EMPTY_DOC = JSON.stringify({ type: "doc", content: [] });

export default function NoteForm() {
  const contentInputRef = useRef<HTMLInputElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } })],
    content: { type: "doc", content: [] },
    editorProps: {
      attributes: {
        class: "min-h-[240px] outline-none prose prose-neutral max-w-none text-sm leading-relaxed",
        "aria-label": "Note content",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate({ editor }) {
      if (contentInputRef.current) {
        contentInputRef.current.value = JSON.stringify(editor.getJSON());
      }
    },
  });

  return (
    <form action={createNoteAction} className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium text-gray-700">
          Title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          placeholder="Note title"
          defaultValue=""
          className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200 transition"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span id="content-label" className="text-sm font-medium text-gray-700">
          Content
        </span>
        <div
          aria-labelledby="content-label"
          className="rounded-lg border border-gray-300 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200 transition overflow-hidden"
        >
          <EditorToolbar editor={editor} />
          <div className="px-4 py-3">
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      <input
        ref={contentInputRef}
        type="hidden"
        name="contentJson"
        defaultValue={EMPTY_DOC}
      />

      <div className="flex justify-end">
        <button
          type="submit"
          className="rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-medium px-5 py-2 transition"
        >
          Create note
        </button>
      </div>
    </form>
  );
}
