"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Trash2, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBudgetSummary } from "@/features/budget/budget-summary";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import type { BudgetSummary } from "@/services/budget";

export interface ExpenseRow {
  id: string;
  name: string;
  amount: number;
  date: string;
  status: "PLANNED" | "PAID";
  paidByName: string | null;
  notes: string | null;
  category: { id: string; name: string } | null;
  hasReceipt: boolean;
}

interface ExpenseListProps {
  activityId: string;
  budgetId: string;
  initialSummary: BudgetSummary;
  initialExpenses: ExpenseRow[];
}

export function ExpenseList({ activityId, budgetId, initialSummary, initialExpenses }: ExpenseListProps) {
  const { data: summary } = useBudgetSummary(activityId, initialSummary);
  const categories = summary?.categories ?? initialSummary.categories;

  const [expenses, setExpenses] = useState(initialExpenses);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: "",
    amount: "",
    categoryId: "",
    paidByName: "",
    notes: "",
    date: format(new Date(), "yyyy-MM-dd"),
    status: "PLANNED" as "PLANNED" | "PAID",
    receiptUrl: "",
  });

  const queryClient = useQueryClient();
  const invalidateSummary = () => queryClient.invalidateQueries({ queryKey: ["budget-summary", activityId] });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budgetId,
          name: form.name,
          amount: Number(form.amount),
          categoryId: form.categoryId || null,
          paidByName: form.paidByName || null,
          notes: form.notes || null,
          date: new Date(form.date).toISOString(),
          status: form.status,
          receiptUrl: form.receiptUrl || null,
        }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: ({ expense }) => {
      const category = categories.find((c) => c.id === form.categoryId) ?? null;
      setExpenses((prev) => [
        {
          id: expense.id,
          name: expense.name,
          amount: Number(expense.amount),
          date: expense.date,
          status: expense.status,
          paidByName: expense.paidByName,
          notes: expense.notes,
          category: category ? { id: category.id, name: category.name } : null,
          hasReceipt: !!form.receiptUrl,
        },
        ...prev,
      ]);
      setForm({
        name: "",
        amount: "",
        categoryId: "",
        paidByName: "",
        notes: "",
        date: format(new Date(), "yyyy-MM-dd"),
        status: "PLANNED",
        receiptUrl: "",
      });
      setOpen(false);
      invalidateSummary();
      toast.success("Expense logged");
    },
    onError: () => toast.error("Couldn't add that expense."),
  });

  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "PLANNED" | "PAID" }) => {
      const res = await fetch(`/api/expenses/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
    },
    onSettled: invalidateSummary,
    onError: () => toast.error("Couldn't update that expense."),
  });

  const deleteWithUndo = useUndoableDelete().deleteWithUndo;

  function handleDelete(id: string) {
    const index = expenses.findIndex((e) => e.id === id);
    const expense = expenses[index];
    if (!expense) return;

    deleteWithUndo({
      id,
      label: "Expense deleted",
      onRemoveLocal: () => setExpenses((prev) => prev.filter((e) => e.id !== id)),
      onRestoreLocal: () =>
        setExpenses((prev) => {
          const next = [...prev];
          next.splice(index, 0, expense);
          return next;
        }),
      onCommit: async () => {
        const res = await fetch(`/api/expenses/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        invalidateSummary();
      },
    });
  }

  function handleToggleStatus(row: ExpenseRow) {
    const nextStatus = row.status === "PAID" ? "PLANNED" : "PAID";
    setExpenses((prev) => prev.map((e) => (e.id === row.id ? { ...e, status: nextStatus } : e)));
    toggleStatusMutation.mutate({ id: row.id, status: nextStatus });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Expenses</h2>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus className="h-3.5 w-3.5" /> Log expense
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-80">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (form.name.trim() && Number(form.amount) > 0) createMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} placeholder="Van rental" autoFocus />
              </div>
              <div className="flex gap-2">
                <div className="flex-1 space-y-1.5">
                  <Label>Amount</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.amount}
                    onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                  />
                </div>
                <div className="flex-1 space-y-1.5">
                  <Label>Date</Label>
                  <Input type="date" value={form.date} onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Category</Label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2 text-sm"
                >
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <Label>Paid by</Label>
                <Input
                  value={form.paidByName}
                  onChange={(e) => setForm((f) => ({ ...f, paidByName: e.target.value }))}
                  placeholder="Who paid"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} placeholder="Optional" />
              </div>
              <div className="space-y-1.5">
                <Label>Receipt URL (optional)</Label>
                <Input
                  value={form.receiptUrl}
                  onChange={(e) => setForm((f) => ({ ...f, receiptUrl: e.target.value }))}
                  placeholder="https://..."
                />
              </div>
              <div className="flex gap-1 rounded-lg bg-secondary p-1">
                {(["PLANNED", "PAID"] as const).map((status) => (
                  <button
                    type="button"
                    key={status}
                    onClick={() => setForm((f) => ({ ...f, status }))}
                    className={cn(
                      "flex-1 rounded-md py-1 text-xs font-medium",
                      form.status === status ? "bg-card shadow-sm" : "text-muted-foreground",
                    )}
                  >
                    {status === "PLANNED" ? "Planned" : "Paid"}
                  </button>
                ))}
              </div>
              <Button type="submit" size="sm" className="w-full" disabled={!form.name.trim() || !(Number(form.amount) > 0) || createMutation.isPending}>
                {createMutation.isPending ? "Adding..." : "Add expense"}
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>

      {expenses.length === 0 && (
        <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
          No expenses logged yet.
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        {expenses.map((e) => (
          <div key={e.id} className="group flex items-center gap-3 rounded-lg border border-border px-3 py-2.5">
            <button
              onClick={() => handleToggleStatus(e)}
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide",
                e.status === "PAID" ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground",
              )}
              title="Click to toggle Planned/Paid"
            >
              {e.status}
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-medium">{e.name}</span>
                {e.hasReceipt && <Receipt className="h-3 w-3 shrink-0 text-muted-foreground" />}
              </div>
              <p className="truncate text-xs text-muted-foreground">
                {e.category?.name ?? "Uncategorized"}
                {e.paidByName && ` · Paid by ${e.paidByName}`} · {format(new Date(e.date), "MMM d")}
              </p>
            </div>

            <span className="shrink-0 font-mono text-sm">{e.amount.toLocaleString()}</span>

            <button
              onClick={() => handleDelete(e.id)}
              className="shrink-0 text-muted-foreground opacity-100 sm:opacity-0 hover:text-destructive sm:group-hover:opacity-100"
              aria-label="Delete expense"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
