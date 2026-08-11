import { format } from "date-fns";
import { cn } from "@/lib/utils";
import type { RecentExpense } from "@/services/dashboard";

export function RecentExpensesCard({ expenses }: { expenses: RecentExpense[] }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <h2 className="mb-3 text-base font-semibold text-foreground">Recent Expenses</h2>
      {expenses.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No expenses logged yet.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {expenses.map((e) => (
            <div key={e.id} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm">{e.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {e.activityTitle} · {format(new Date(e.date), "MMM d")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[10px] font-medium uppercase",
                    e.status === "PAID" ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground",
                  )}
                >
                  {e.status}
                </span>
                <span className="font-mono text-sm">
                  {e.currency} {e.amount.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
