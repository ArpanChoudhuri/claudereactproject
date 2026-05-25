import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { createNote, getNotesByUserId } from "@/lib/notes";
import NoteList from "@/components/NoteList";

export const metadata = { title: "Dashboard — NextNotes" };

async function createNoteAction() {
  "use server";
  const session = await getSession(await headers()).catch(() => null);
  if (!session) redirect("/login");
  const note = createNote(session.user.id);
  redirect(`/notes/${note.id}`);
}

export default async function DashboardPage() {
  const session = await getSession(await headers()).catch(() => null);
  if (!session) redirect("/login");

  const notes = getNotesByUserId(session.user.id);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold text-gray-900">My notes</h1>
        <form action={createNoteAction}>
          <button
            type="submit"
            className="rounded-lg bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-medium px-4 py-2 transition-colors"
          >
            New note
          </button>
        </form>
      </div>
      <NoteList notes={notes} />
    </main>
  );
}
