import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { deleteNote, getNoteById, updateNote } from "@/lib/notes";
import { z } from "zod";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const [{ id }, session] = await Promise.all([params, getSession(await headers())]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const note = getNoteById(session.user.id, id);
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(note);
}

const updateSchema = z.object({
  title: z.string().optional(),
  contentJson: z.string().optional(),
});

export async function PUT(req: Request, { params }: Ctx) {
  const [{ id }, session] = await Promise.all([params, getSession(await headers())]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = updateSchema.parse(await req.json());
  const note = updateNote(session.user.id, id, data);
  if (!note) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(note);
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const [{ id }, session] = await Promise.all([params, getSession(await headers())]);
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const ok = deleteNote(session.user.id, id);
  if (!ok) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return new NextResponse(null, { status: 204 });
}
