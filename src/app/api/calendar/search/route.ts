import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { dateKey } from "@/utils/date";

export async function GET(request: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  if (!q || q.length < 2) return NextResponse.json({ results: [] });

  const userId = session.user.id;

  const [activities, scheduleBlocks, tasks] = await Promise.all([
    prisma.activity.findMany({
      where: { plannerDay: { userId }, title: { contains: q, mode: "insensitive" } },
      include: { plannerDay: true },
      take: 10,
    }),
    prisma.scheduleBlock.findMany({
      where: { plannerDay: { userId }, title: { contains: q, mode: "insensitive" } },
      include: { plannerDay: true },
      take: 10,
    }),
    prisma.task.findMany({
      where: { plannerDay: { userId }, title: { contains: q, mode: "insensitive" } },
      include: { plannerDay: true },
      take: 10,
    }),
  ]);

  const results = [
    ...activities.map((a) => ({
      type: "activity" as const,
      id: a.id,
      title: a.title,
      date: dateKey(a.plannerDay.date),
    })),
    ...scheduleBlocks.map((b) => ({
      type: "schedule" as const,
      id: b.id,
      title: b.title,
      date: dateKey(b.plannerDay.date),
    })),
    ...tasks.map((t) => ({
      type: "task" as const,
      id: t.id,
      title: t.title,
      date: dateKey(t.plannerDay.date),
    })),
  ];

  return NextResponse.json({ results });
}
