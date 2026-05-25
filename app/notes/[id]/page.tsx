import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { getNoteById } from "@/lib/notes";
import NoteEditor from "@/components/NoteEditor";

export default async function NoteEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, getSession(await headers())]);
  if (!session) redirect("/login");

  const note = getNoteById(session.user.id, id);
  if (!note) notFound();

  return (
    <main className="flex-1 flex flex-col px-6 lg:px-10 py-8">
      <NoteEditor note={note} />
    </main>
  );
}
