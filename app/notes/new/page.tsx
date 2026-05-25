import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import NoteForm from "@/components/NoteForm";

export const metadata = { title: "New Note — NextNotes" };

export default async function NewNotePage() {
  const session = await getSession(await headers());
  if (!session) redirect("/login");

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <h1 className="text-2xl font-semibold text-gray-900 mb-8">New note</h1>
      <NoteForm />
    </main>
  );
}
