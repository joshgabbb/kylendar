import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { saveNoteSchema } from "@/features/planner/schemas";
import { saveNote } from "@/services/note";
import type { Prisma } from "@prisma/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = saveNoteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  const note = await saveNote(
    session.user.id,
    parsed.data.plannerDayId,
    parsed.data.content as Prisma.InputJsonValue,
  );
  return NextResponse.json({ note });
}
