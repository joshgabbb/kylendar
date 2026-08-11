import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { addParticipantSchema } from "@/features/budget/schemas";
import { addParticipant } from "@/services/activity";

export async function POST(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const parsed = addParticipantSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });

  try {
    const participant = await addParticipant(
      session.user.id,
      parsed.data.activityId,
      parsed.data.name,
      parsed.data.email,
    );
    return NextResponse.json({ participant }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Activity not found" }, { status: 404 });
  }
}
