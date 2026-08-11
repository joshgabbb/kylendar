/**
 * Run with: npm run db:seed
 * Creates one demo user and one fully populated day (schedule, checklist,
 * note, an activity with a budget/categories/expenses) so the UI has
 * something real to render as soon as Phase 4/5/6 land — no need to
 * manually click through forms just to see the app work.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { toDateOnly } from "../src/utils/date";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const user = await prisma.user.upsert({
    where: { email: "demo@planner.app" },
    update: {},
    create: {
      email: "demo@planner.app",
      name: "Demo User",
      passwordHash,
    },
  });

  // Normalize "today" to UTC midnight via the same helper the rest of the
  // app uses for every write (see services/calendar.ts::getOrCreatePlannerDay).
  // Using `new Date(); date.setHours(0,0,0,0)` instead would set *local*
  // midnight — for any timezone ahead of UTC (e.g. UTC+8), that instant
  // falls on the *previous* UTC calendar day, so the row silently gets
  // stored one day early. toDateOnly() avoids that by deriving the
  // UTC-midnight timestamp directly from the intended Y/M/D.
  const today = toDateOnly(new Date());

  const day = await prisma.plannerDay.upsert({
    where: { userId_date: { userId: user.id, date: today } },
    update: {},
    create: {
      userId: user.id,
      date: today,
    },
  });

  await prisma.scheduleBlock.createMany({
    data: [
      {
        plannerDayId: day.id,
        title: "Gym",
        startTime: new Date(`${today.toISOString().slice(0, 10)}T08:00:00Z`),
        endTime: new Date(`${today.toISOString().slice(0, 10)}T09:00:00Z`),
        colorLabel: "time",
        sortOrder: 0,
      },
      {
        plannerDayId: day.id,
        title: "Team meeting",
        startTime: new Date(`${today.toISOString().slice(0, 10)}T10:00:00Z`),
        endTime: new Date(`${today.toISOString().slice(0, 10)}T11:00:00Z`),
        colorLabel: "time",
        sortOrder: 1,
      },
    ],
    skipDuplicates: true,
  });

  await prisma.task.createMany({
    data: [
      { plannerDayId: day.id, userId: user.id, title: "Book hotel", sortOrder: 0 },
      { plannerDayId: day.id, userId: user.id, title: "Buy groceries", isCompleted: true, sortOrder: 1 },
      { plannerDayId: day.id, userId: user.id, title: "Submit report", sortOrder: 2 },
    ],
    skipDuplicates: true,
  });

  await prisma.note.create({
    data: {
      plannerDayId: day.id,
      userId: user.id,
      content: {
        type: "doc",
        content: [
          {
            type: "paragraph",
            content: [{ type: "text", text: "Pack sunscreen and the beach umbrella." }],
          },
        ],
      },
    },
  });

  const activity = await prisma.activity.create({
    data: {
      plannerDayId: day.id,
      title: "Beach Trip",
      description: "Weekend trip with friends",
      location: "La Union",
      status: "PLANNING",
      startTime: new Date(`${today.toISOString().slice(0, 10)}T13:00:00Z`),
      endTime: new Date(`${today.toISOString().slice(0, 10)}T20:00:00Z`),
      colorLabel: "money",
      budget: {
        create: {
          currency: "PHP",
          categories: {
            create: [
              { name: "Transportation", allocatedAmount: 1200, sortOrder: 0 },
              { name: "Food", allocatedAmount: 2500, sortOrder: 1 },
              { name: "Hotel", allocatedAmount: 4000, sortOrder: 2 },
              { name: "Entrance Fee", allocatedAmount: 300, sortOrder: 3 },
              { name: "Miscellaneous", allocatedAmount: 500, sortOrder: 4 },
            ],
          },
        },
      },
    },
    include: { budget: { include: { categories: true } } },
  });

  const categories = activity.budget!.categories;
  const findCat = (name: string): string => {
    const match = categories.find((c: { name: string; id: string }) => c.name === name);
    if (!match) throw new Error(`Seed error: category "${name}" not found`);
    return match.id;
  };

  await prisma.expense.createMany({
    data: [
      {
        budgetId: activity.budget!.id,
        categoryId: findCat("Transportation"),
        name: "Van rental",
        amount: 1100,
        paidByName: "Demo User",
        date: today,
        status: "PAID",
      },
      {
        budgetId: activity.budget!.id,
        categoryId: findCat("Food"),
        name: "Grocery run for the weekend",
        amount: 980,
        paidByName: "Demo User",
        date: today,
        status: "PAID",
      },
    ],
  });

  console.log("Seed complete:", { user: user.email, day: day.date, activity: activity.title });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
