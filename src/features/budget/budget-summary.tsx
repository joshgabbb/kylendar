"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { BudgetSummary } from "@/services/budget";

interface BudgetSummaryPanelProps {
  activityId: string;
  initialSummary: BudgetSummary;
}

function formatMoney(amount: number, currency: string) {
  return `${currency} ${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

async function fetchSummary(activityId: string): Promise<BudgetSummary> {
  const res = await fetch(`/api/activities/${activityId}/budget`);
  if (!res.ok) throw new Error("Failed to load budget");
  const body = await res.json();
  return body.summary;
}

export function useBudgetSummary(activityId: string, initialSummary: BudgetSummary) {
  return useQuery({
    queryKey: ["budget-summary", activityId],
    queryFn: () => fetchSummary(activityId),
    initialData: initialSummary,
  });
}

export function BudgetSummaryPanel({ activityId, initialSummary }: BudgetSummaryPanelProps) {
  const { data: summary } = useBudgetSummary(activityId, initialSummary);
  const s = summary ?? initialSummary;

  const usageClamped = Math.min(100, s.usagePercent);

  const metrics = [
    { label: "Expected Total", value: s.expectedTotal, tone: "text-foreground" },
    { label: "Actual Spending", value: s.actualSpending, tone: "text-money" },
    { label: "Remaining Budget", value: s.remainingBudget, tone: s.remainingBudget < 0 ? "text-destructive" : "text-success" },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      {s.isOverBudget && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Over budget by {formatMoney(Math.abs(s.difference), s.currency)}
        </div>
      )}

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {metrics.map((m) => (
          <div key={m.label}>
            <p className="text-xs text-muted-foreground">{m.label}</p>
            <p className={cn("font-display text-lg", m.tone)}>{formatMoney(m.value, s.currency)}</p>
          </div>
        ))}
      </div>

      <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
        <span>Budget usage</span>
        <span>{s.usagePercent.toFixed(0)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn("h-full rounded-full transition-all", s.isOverBudget ? "bg-destructive" : "bg-money")}
          style={{ width: `${usageClamped}%` }}
        />
      </div>

      {s.plannedSpending > 0 && (
        <p className="mt-2 text-xs text-muted-foreground">
          Plus {formatMoney(s.plannedSpending, s.currency)} planned but not yet paid.
        </p>
      )}
    </div>
  );
}
