"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import type { Note } from "@/lib/notes";
import EditorToolbar from "./EditorToolbar";
import ShareToggle from "./ShareToggle";
import DeleteNoteButton from "./DeleteNoteButton";

const SAVE_DELAY = 1000;

export default function NoteEditor({ note: initial }: { note: Note }) {
  const [note, setNote] = useState(initial);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "unsaved">("saved");
  const titleRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const save = useCallback(
    async (title: string, contentJson: string) => {
      setSaveStatus("saving");
      const res = await fetch(`/api/notes/${note.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, contentJson }),
      });
      if (res.ok) {
        setNote(await res.json());
        setSaveStatus("saved");
      } else {
        setSaveStatus("unsaved");
      }
    },
    [note.id]
  );

  const scheduleSave = useCallback(
    (title: string, contentJson: string) => {
      setSaveStatus("unsaved");
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => save(title, contentJson), SAVE_DELAY);
    },
    [save]
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [1, 2, 3] } })],
    content: JSON.parse(note.contentJson),
    editorProps: {
      attributes: {
        class:
          "min-h-[500px] outline-none prose prose-neutral max-w-none text-sm leading-relaxed",
        "aria-label": "Note content",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onUpdate({ editor }) {
      scheduleSave(
        titleRef.current?.value ?? note.title,
        JSON.stringify(editor.getJSON())
      );
    },
  });

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  return (
    <div className="flex flex-col gap-6 flex-1">
      <div className="sticky top-0 bg-white z-10 py-2 border-b border-gray-100 -mx-6 lg:-mx-10 px-6 lg:px-10 flex items-center justify-between flex-wrap gap-3">
        <ShareToggle note={note} />
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">
            {saveStatus === "saving" ? "Saving…" : saveStatus === "unsaved" ? "Unsaved" : "Saved"}
          </span>
          <DeleteNoteButton noteId={note.id} />
        </div>
      </div>

      <input
        ref={titleRef}
        type="text"
        defaultValue={note.title}
        onChange={(e) =>
          scheduleSave(
            e.target.value,
            editor ? JSON.stringify(editor.getJSON()) : note.contentJson
          )
        }
        placeholder="Note title"
        className="text-2xl font-semibold text-gray-900 outline-none border-none bg-transparent placeholder-gray-300 w-full"
      />

      <div className="rounded-lg border border-gray-200 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-200 transition overflow-hidden">
        <EditorToolbar editor={editor} />
        <div className="px-4 py-3">
          <EditorContent editor={editor} />
        </div>
      </div>
    </div>
  );
}
