import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { createNote, getNotesByUserId } from "@/lib/notes";
import { z } from "zod";

export async function GET() {
  const session = await getSession(await headers());
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(getNotesByUserId(session.user.id));
}

const createSchema = z.object({
  title: z.string().optional(),
  contentJson: z.string().optional(),
});

export async function POST(req: Request) {
  const session = await getSession(await headers());
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const data = createSchema.parse(await req.json());
  return NextResponse.json(createNote(session.user.id, data), { status: 201 });
}
