"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, Pencil } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

interface MonthlyBudgetData {
  wantsLimit: number | null;
  needsLimit: number | null;
  spend: { wants: number; needs: number };
}

async function fetchMonthlyBudget(monthKey: string): Promise<MonthlyBudgetData> {
  const res = await fetch(`/api/monthly-budget?month=${monthKey}`);
  if (!res.ok) throw new Error();
  return res.json();
}

function CapRow({
  label,
  spent,
  limit,
  colorClass,
}: {
  label: string;
  spent: number;
  limit: number | null;
  colorClass: string;
}) {
  if (limit === null) {
    return (
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm text-muted-foreground">₱{spent.toLocaleString()} spent · no cap set</p>
      </div>
    );
  }

  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  const isOver = spent > limit;

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className={isOver ? "font-medium text-destructive" : "text-muted-foreground"}>
          ₱{spent.toLocaleString()} / ₱{limit.toLocaleString()}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className={cn("h-full rounded-full", isOver ? "bg-destructive" : colorClass)}
          style={{ width: `${Math.min(100, pct)}%` }}
        />
      </div>
    </div>
  );
}

export function BudgetSummaryCard({ monthLabel, monthKey }: { monthLabel: string; monthKey: string }) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [wantsDraft, setWantsDraft] = useState("");
  const [needsDraft, setNeedsDraft] = useState("");

  const { data } = useQuery({
    queryKey: ["monthly-budget", monthKey],
    queryFn: () => fetchMonthlyBudget(monthKey),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/monthly-budget", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          month: monthKey,
          wantsLimit: wantsDraft ? Number(wantsDraft) : null,
          needsLimit: needsDraft ? Number(needsDraft) : null,
        }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: (limits) => {
      queryClient.setQueryData(["monthly-budget", monthKey], (old: MonthlyBudgetData | undefined) => ({
        ...(old ?? { spend: { wants: 0, needs: 0 } }),
        ...limits,
      }));
      setIsEditing(false);
      toast.success("Monthly budget saved");
    },
    onError: () => toast.error("Couldn't save that."),
  });

  const hasAnyCap = data && (data.wantsLimit !== null || data.needsLimit !== null);

  if (!data || isEditing || !hasAnyCap) {
    return (
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <h2 className="mb-3 text-base font-semibold text-foreground">Budget — {monthLabel}</h2>
        <p className="mb-2 text-xs text-muted-foreground">
          Set how much you want to spend this month on Wants and on Necessities — leave either blank to skip it.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-2"
        >
          <div className="flex items-center gap-2">
            <Label className="w-24 shrink-0 text-xs">Necessities</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder={data?.needsLimit ? String(data.needsLimit) : "e.g. 6000"}
              value={needsDraft}
              onChange={(e) => setNeedsDraft(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="flex items-center gap-2">
            <Label className="w-24 shrink-0 text-xs">Wants</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              placeholder={data?.wantsLimit ? String(data.wantsLimit) : "e.g. 4000"}
              value={wantsDraft}
              onChange={(e) => setWantsDraft(e.target.value)}
              className="h-9"
            />
          </div>
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={saveMutation.isPending}>
              {saveMutation.isPending ? "Saving..." : "Save"}
            </Button>
            {hasAnyCap && (
              <Button type="button" size="sm" variant="ghost" onClick={() => setIsEditing(false)}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </div>
    );
  }

  const totalSpent = data.spend.wants + data.spend.needs;
  const totalLimit = (data.wantsLimit ?? 0) + (data.needsLimit ?? 0);
  const isOverAny = (data.wantsLimit !== null && data.spend.wants > data.wantsLimit) ||
    (data.needsLimit !== null && data.spend.needs > data.needsLimit);

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Budget — {monthLabel}</h2>
        <button
          onClick={() => {
            setNeedsDraft(data.needsLimit ? String(data.needsLimit) : "");
            setWantsDraft(data.wantsLimit ? String(data.wantsLimit) : "");
            setIsEditing(true);
          }}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <Pencil className="h-3 w-3" /> Edit
        </button>
      </div>

      {isOverAny && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2 text-xs text-destructive">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          You&apos;re over budget on {data.needsLimit !== null && data.spend.needs > data.needsLimit ? "Necessities" : "Wants"}
        </div>
      )}

      <div className="space-y-3">
        <CapRow label="Necessities" spent={data.spend.needs} limit={data.needsLimit} colorClass="bg-time" />
        <CapRow label="Wants" spent={data.spend.wants} limit={data.wantsLimit} colorClass="bg-money" />
      </div>

      {totalLimit > 0 && (
        <p className="mt-3 text-xs text-muted-foreground">
          ₱{totalSpent.toLocaleString()} total spent of ₱{totalLimit.toLocaleString()} budgeted this month.
        </p>
      )}
    </div>
  );
}
