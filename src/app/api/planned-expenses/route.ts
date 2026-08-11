import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getAllPlannedExpenses } from "@/services/planned-expenses";
import { parseDateOnly } from "@/utils/date";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month"); // "yyyy-MM-dd" (first of month), omit for all time

  const result = await getAllPlannedExpenses(session.user.id, month ? parseDateOnly(month) : undefined);
  return NextResponse.json(result);
}
