"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { createNote } from "@/lib/notes";

export async function createNoteAction(formData: FormData) {
  const user = await getCurrentUser(await headers());
  if (!user) redirect("/login");

  const title = (formData.get("title") as string | null) ?? "";
  const contentJson = (formData.get("contentJson") as string | null) ?? "";

  const note = createNote(user.id, { title, contentJson });
  redirect(`/notes/${note.id}`);
}
