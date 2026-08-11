import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getCalendarRange } from "@/services/calendar";
import { parseDateOnly } from "@/utils/date";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const start = searchParams.get("start");
  const end = searchParams.get("end");
  if (!start || !end) {
    return NextResponse.json({ error: "start and end query params are required" }, { status: 400 });
  }

  const range = await getCalendarRange(session.user.id, parseDateOnly(start), parseDateOnly(end));
  return NextResponse.json({ days: Object.fromEntries(range) });
}
