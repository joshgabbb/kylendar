"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, Trash2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";

interface IncomeRow {
  id: string;
  amount: number;
  type: "INCOME" | "DEDUCTION";
  source: string;
  date: string;
}

async function fetchIncome(monthKey: string): Promise<IncomeRow[]> {
  const res = await fetch(`/api/income?month=${monthKey}`);
  if (!res.ok) throw new Error();
  const body = await res.json();
  return body.incomes;
}

export function IncomeCard({ monthKey, monthLabel }: { monthKey: string; monthLabel: string }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<"INCOME" | "DEDUCTION">("INCOME");
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("");
  const { deleteWithUndo } = useUndoableDelete();

  const { data: incomes = [] } = useQuery({
    queryKey: ["income", monthKey],
    queryFn: () => fetchIncome(monthKey),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/income", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), type, source, date: monthKey }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: ({ income }) => {
      queryClient.setQueryData<IncomeRow[]>(["income", monthKey], (old = []) => [
        { id: income.id, amount: Number(income.amount), type: income.type, source: income.source, date: income.date },
        ...old,
      ]);
      setAmount("");
      setSource("");
      setOpen(false);
      toast.success(type === "INCOME" ? "Income logged" : "Deduction logged");
    },
    onError: () => toast.error("Couldn't log that."),
  });

  function handleDelete(id: string) {
    const index = incomes.findIndex((i) => i.id === id);
    const row = incomes[index];
    if (!row) return;

    deleteWithUndo({
      id,
      label: "Entry deleted",
      onRemoveLocal: () =>
        queryClient.setQueryData<IncomeRow[]>(["income", monthKey], (old = []) => old.filter((i) => i.id !== id)),
      onRestoreLocal: () =>
        queryClient.setQueryData<IncomeRow[]>(["income", monthKey], (old = []) => {
          const next = [...old];
          next.splice(index, 0, row);
          return next;
        }),
      onCommit: async () => {
        const res = await fetch(`/api/income/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
      },
    });
  }

  const totalIncome = incomes.filter((i) => i.type === "INCOME").reduce((sum, i) => sum + i.amount, 0);
  const totalDeductions = incomes.filter((i) => i.type === "DEDUCTION").reduce((sum, i) => sum + i.amount, 0);
  const net = totalIncome - totalDeductions;

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Income — {monthLabel}</h2>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="h-3.5 w-3.5" /> Log entry
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[min(90vw,20rem)]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (Number(amount) > 0 && source.trim()) createMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="flex gap-1 rounded-lg bg-secondary p-1">
                {(["INCOME", "DEDUCTION"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => setType(t)}
                    className={cn(
                      "flex-1 rounded-md py-1.5 text-sm font-medium",
                      type === t ? "bg-card shadow-sm" : "text-muted-foreground",
                    )}
                  >
                    {t === "INCOME" ? "Income" : "Deduct"}
                  </button>
                ))}
              </div>
              <div className="space-y-1.5">
                <Label>{type === "INCOME" ? "Source" : "Purpose"}</Label>
                <Input
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder={type === "INCOME" ? "Allowance, Salary..." : "Sent to family, groceries..."}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <Label>Amount</Label>
                <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <Button type="submit" size="sm" className="w-full" disabled={!(Number(amount) > 0) || !source.trim() || createMutation.isPending}>
                {createMutation.isPending ? "Adding..." : "Add"}
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-2">
        <div>
          <p className="text-xs text-muted-foreground">Income</p>
          <p className="font-display text-xl text-success">₱{totalIncome.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Deducted</p>
          <p className="font-display text-xl text-destructive">₱{totalDeductions.toLocaleString()}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Net</p>
          <p className={cn("font-display text-xl", net < 0 ? "text-destructive" : "text-foreground")}>
            ₱{net.toLocaleString()}
          </p>
        </div>
      </div>

      {incomes.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">No entries logged this month.</p>
      ) : (
        <div className="flex flex-col gap-1.5">
          {incomes.map((i) => {
            const isAuto = i.source.startsWith("Expense:") || i.source.startsWith("Savings");
            return (
              <div key={i.id} className="group flex items-center justify-between rounded-lg border border-border px-3 py-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  {isAuto && <Sparkles className="h-3 w-3 shrink-0 text-muted-foreground" aria-label="Auto-generated" />}
                  <div className="min-w-0">
                    <p className="truncate text-sm">{i.source}</p>
                    <p className="text-xs text-muted-foreground">{format(new Date(i.date), "MMM d")}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className={cn("font-mono text-sm", i.type === "DEDUCTION" ? "text-destructive" : "text-success")}>
                    {i.type === "DEDUCTION" ? "-" : "+"}₱{i.amount.toLocaleString()}
                  </span>
                  <button
                    onClick={() => handleDelete(i.id)}
                    className="text-muted-foreground opacity-100 hover:text-destructive sm:opacity-0 sm:group-hover:opacity-100"
                    aria-label="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
