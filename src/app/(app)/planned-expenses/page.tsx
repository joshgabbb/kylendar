"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format, addMonths, startOfMonth } from "date-fns";
import { ArrowLeft, ChevronLeft, ChevronRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { dateKey } from "@/utils/date";
import { Button } from "@/components/ui/button";
import type { PlannedExpensesResult, PlannedExpenseRow } from "@/services/planned-expenses";

async function fetchPlanned(monthKey: string | null): Promise<PlannedExpensesResult> {
  const url = monthKey ? `/api/planned-expenses?month=${monthKey}` : "/api/planned-expenses";
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to load");
  return res.json();
}

export default function PlannedExpensesPage() {
  const [month, setMonth] = useState<Date | null>(() => startOfMonth(new Date()));
  const monthKey = month ? dateKey(month) : null;
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["planned-expenses", monthKey],
    queryFn: () => fetchPlanned(monthKey),
  });

  const markPaidMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "PAID" }),
      });
      if (!res.ok) throw new Error();
    },
    onMutate: async (id: string) => {
      // Remove it from this list immediately — it's no longer "planned"
      // once paid — and recompute the Wants/Needs totals to match.
      const previous = queryClient.getQueryData<PlannedExpensesResult>(["planned-expenses", monthKey]);
      queryClient.setQueryData<PlannedExpensesResult>(["planned-expenses", monthKey], (old) => {
        if (!old) return old;
        const row = old.rows.find((r) => r.id === id);
        if (!row) return old;
        return {
          rows: old.rows.filter((r) => r.id !== id),
          totalWants: row.type === "WANT" ? old.totalWants - row.amount : old.totalWants,
          totalNeeds: row.type === "NEED" ? old.totalNeeds - row.amount : old.totalNeeds,
        };
      });
      return { previous, row: previous?.rows.find((r) => r.id === id) };
    },
    onSuccess: (_data, id, context) => {
      toast.success("Marked as paid");
      // Everything downstream that reads this activity's budget, this
      // day's commitment ring on the calendar, and the dashboard's
      // spending totals all need to know this changed too.
      if (context?.row) {
        queryClient.invalidateQueries({ queryKey: ["budget-summary", context.row.activityId] });
      }
      queryClient.invalidateQueries({ queryKey: ["calendar-range"] });
      queryClient.invalidateQueries({ queryKey: ["income"] });
    },
    onError: (_err, id, context) => {
      toast.error("Couldn't mark that as paid — try again.");
      if (context?.previous) {
        queryClient.setQueryData(["planned-expenses", monthKey], context.previous);
      }
    },
  });

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <Link href="/dashboard" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to dashboard
      </Link>

      <h1 className="mb-1 font-display text-3xl">Planned Expenses</h1>
      <p className="mb-6 text-base text-muted-foreground">
        Everything you&apos;ve logged as planned but haven&apos;t paid yet.
      </p>

      <div className="mb-6 flex items-center justify-between rounded-xl border border-border bg-card p-2 shadow-sm">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMonth((m) => (m ? addMonths(m, -1) : m))}
          disabled={!month}
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <span className="font-display text-lg">{month ? format(month, "MMMM yyyy") : "All time"}</span>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMonth((m) => (m ? addMonths(m, 1) : m))}
            disabled={!month}
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button
            variant={month ? "outline" : "secondary"}
            size="sm"
            onClick={() => setMonth((m) => (m ? null : startOfMonth(new Date())))}
          >
            {month ? "All time" : "This month"}
          </Button>
        </div>
      </div>

      {isLoading && <p className="py-16 text-center text-sm text-muted-foreground">Loading…</p>}

      {data && (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">Necessities</p>
              <p className="font-display text-2xl">₱{data.totalNeeds.toLocaleString()}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
              <p className="text-sm text-muted-foreground">Wants</p>
              <p className="font-display text-2xl text-money">₱{data.totalWants.toLocaleString()}</p>
            </div>
          </div>

          {data.rows.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
              Nothing planned {month ? "for this month" : ""} — everything you&apos;ve logged has been paid.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {data.rows.map((row: PlannedExpenseRow) => (
                <div
                  key={row.id}
                  className={cn(
                    "flex items-center gap-3 rounded-lg border border-border bg-card px-3 py-3 shadow-sm",
                    row.type === "WANT" ? "border-l-4 border-l-money" : "border-l-4 border-l-time",
                  )}
                >
                  <Link href={`/activity/${row.activityId}`} className="min-w-0 flex-1 hover:underline">
                    <p className="truncate text-base font-medium">{row.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {row.activityTitle}
                      {row.categoryName && ` · ${row.categoryName}`} · {format(new Date(row.date), "MMM d")}
                    </p>
                  </Link>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-xs font-medium uppercase",
                      row.type === "WANT" ? "bg-money-subtle text-money" : "bg-time-subtle text-time",
                    )}
                  >
                    {row.type === "WANT" ? "Want" : "Need"}
                  </span>
                  <span className="shrink-0 font-mono text-base">₱{row.amount.toLocaleString()}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="shrink-0"
                    disabled={markPaidMutation.isPending && markPaidMutation.variables === row.id}
                    onClick={() => markPaidMutation.mutate(row.id)}
                  >
                    <Check className="h-3.5 w-3.5" /> Paid
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
