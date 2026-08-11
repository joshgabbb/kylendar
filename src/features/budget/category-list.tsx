"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useBudgetSummary } from "@/features/budget/budget-summary";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import type { BudgetSummary } from "@/services/budget";

interface CategoryListProps {
  activityId: string;
  budgetId: string;
  initialSummary: BudgetSummary;
}

export function CategoryList({ activityId, budgetId, initialSummary }: CategoryListProps) {
  const { data: summary } = useBudgetSummary(activityId, initialSummary);
  const categories = summary?.categories ?? initialSummary.categories;
  const currency = summary?.currency ?? initialSummary.currency;

  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState<"NEED" | "WANT">("NEED");
  const queryClient = useQueryClient();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["budget-summary", activityId] });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/budget-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ budgetId, name, allocatedAmount: Number(amount), type }),
      });
      if (!res.ok) throw new Error();
    },
    onSuccess: () => {
      setName("");
      setAmount("");
      setType("NEED");
      invalidate();
    },
    onError: () => toast.error("Couldn't add that category."),
  });

  const deleteWithUndo = useUndoableDelete().deleteWithUndo;

  function handleDelete(id: string) {
    const category = categories.find((c) => c.id === id);
    if (!category) return;

    deleteWithUndo({
      id,
      label: "Category deleted",
      onRemoveLocal: () =>
        queryClient.setQueryData<BudgetSummary>(["budget-summary", activityId], (old) =>
          old ? { ...old, categories: old.categories.filter((c) => c.id !== id) } : old,
        ),
      onRestoreLocal: () =>
        queryClient.setQueryData<BudgetSummary>(["budget-summary", activityId], (old) =>
          old ? { ...old, categories: [...old.categories, category] } : old,
        ),
      onCommit: async () => {
        const res = await fetch(`/api/budget-categories/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        invalidate();
      },
    });
  }

  const updateTypeMutation = useMutation({
    mutationFn: async ({ id, nextType }: { id: string; nextType: "NEED" | "WANT" }) => {
      const res = await fetch(`/api/budget-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: nextType }),
      });
      if (!res.ok) throw new Error();
    },
    onSettled: invalidate,
    onError: () => toast.error("Couldn't update that category."),
  });

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-base font-semibold text-foreground">Categories</h2>

      {categories.length === 0 && (
        <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
          No categories yet — add your first below.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {categories.map((c) => {
          const pct = c.allocatedAmount > 0 ? Math.min(100, (c.spentAmount / c.allocatedAmount) * 100) : 0;
          const isOver = c.spentAmount > c.allocatedAmount && c.allocatedAmount > 0;
          return (
            <div key={c.id} className="group rounded-lg border border-border p-2.5">
              <div className="mb-1 flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium">{c.name}</span>
                  <button
                    onClick={() =>
                      updateTypeMutation.mutate({ id: c.id, nextType: c.type === "WANT" ? "NEED" : "WANT" })
                    }
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                      c.type === "WANT" ? "bg-time-subtle text-time" : "bg-secondary text-muted-foreground",
                    )}
                    title="Click to toggle Want/Need"
                  >
                    {c.type === "WANT" ? "Want" : "Need"}
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {currency} {c.spentAmount.toLocaleString()} / {c.allocatedAmount.toLocaleString()}
                  </span>
                  <button
                    onClick={() => handleDelete(c.id)}
                    className="text-muted-foreground opacity-100 sm:opacity-0 hover:text-destructive sm:group-hover:opacity-100"
                    aria-label="Delete category"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-secondary">
                <div
                  className={cn("h-full rounded-full", isOver ? "bg-destructive" : "bg-money")}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim() && Number(amount) > 0) createMutation.mutate();
        }}
        className="flex flex-col gap-2 pt-1"
      >
        <div className="flex items-center gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name" className="h-9" />
          <Input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount"
            type="number"
            min="0"
            step="0.01"
            className="h-9 w-28"
          />
          <Button type="submit" size="icon" variant="outline" className="h-9 w-9 shrink-0" disabled={!name.trim() || !(Number(amount) > 0)}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex gap-1 rounded-lg bg-secondary p-1">
          {(["NEED", "WANT"] as const).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setType(t)}
              className={cn(
                "flex-1 rounded-md py-1 text-xs font-medium",
                type === t ? "bg-card shadow-sm" : "text-muted-foreground",
              )}
            >
              {t === "NEED" ? "Necessity" : "Want"}
            </button>
          ))}
        </div>
      </form>
    </div>
  );
}
