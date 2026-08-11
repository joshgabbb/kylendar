import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getActivityDetail } from "@/services/activity";
import { getBudgetSummary } from "@/services/budget";
import { ActivityHeader } from "@/features/budget/activity-header";
import { BudgetSummaryPanel } from "@/features/budget/budget-summary";
import { BudgetPieChart } from "@/features/budget/budget-pie-chart";
import { CategoryList } from "@/features/budget/category-list";
import { ExpenseList, type ExpenseRow } from "@/features/budget/expense-list";
import { Participants } from "@/features/budget/participants";

export default async function ActivityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session) notFound();

  let activity, summary;
  try {
    [activity, summary] = await Promise.all([
      getActivityDetail(session.user.id, id),
      getBudgetSummary(session.user.id, id),
    ]);
  } catch {
    notFound();
  }

  if (!activity.budget) notFound(); // every Activity is created with a Budget (1:1) — defensive only

  const expenseRows: ExpenseRow[] = activity.budget.expenses.map((e) => ({
    id: e.id,
    name: e.name,
    amount: Number(e.amount),
    date: e.date.toISOString(),
    status: e.status,
    paidByName: e.paidByName,
    notes: e.notes,
    category: e.category ? { id: e.category.id, name: e.category.name } : null,
    hasReceipt: e.attachments.length > 0,
  }));

  return (
    <div className="mx-auto max-w-3xl px-6 py-8">
      <Link
        href={`/day/${format(activity.plannerDay.date, "yyyy-MM-dd")}`}
        className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to {format(activity.plannerDay.date, "MMMM d")}
      </Link>

      <div className="flex flex-col gap-6">
        <ActivityHeader
          initial={{
            id: activity.id,
            title: activity.title,
            description: activity.description,
            location: activity.location,
            startTime: activity.startTime ? activity.startTime.toISOString() : null,
            endTime: activity.endTime ? activity.endTime.toISOString() : null,
            status: activity.status,
            colorLabel: activity.colorLabel,
          }}
        />

        <Participants
          activityId={activity.id}
          initial={activity.participants.map((p) => ({ id: p.id, name: p.name, email: p.email }))}
        />

        <BudgetSummaryPanel activityId={activity.id} initialSummary={summary} />

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <BudgetPieChart activityId={activity.id} initialSummary={summary} />
          <CategoryList activityId={activity.id} budgetId={activity.budget.id} initialSummary={summary} />
        </div>

        <ExpenseList
          activityId={activity.id}
          budgetId={activity.budget.id}
          initialSummary={summary}
          initialExpenses={expenseRows}
        />
      </div>
    </div>
  );
}
