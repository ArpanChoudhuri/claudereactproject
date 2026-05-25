import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { toggleNotePublic } from "@/lib/notes";
import { z } from "zod";

const schema = z.object({ isPublic: z.boolean() });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, getSession(await headers())]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { isPublic } = schema.parse(await req.json());
  const note = toggleNotePublic(session.user.id, id, isPublic);
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(note);
}
