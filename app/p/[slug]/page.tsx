import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getNoteByPublicSlug } from "@/lib/notes";
import PublicNoteViewer from "@/components/PublicNoteViewer";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const note = getNoteByPublicSlug(slug);
  if (!note) return { title: "Note not found" };
  return {
    title: `${note.title} — NextNotes`,
    openGraph: { title: note.title, type: "article" },
  };
}

export default async function PublicNotePage({ params }: Props) {
  const { slug } = await params;
  const note = getNoteByPublicSlug(slug);
  if (!note) notFound();

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <PublicNoteViewer note={note} />
    </main>
  );
}
