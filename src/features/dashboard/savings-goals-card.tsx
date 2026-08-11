"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { Plus, PiggyBank, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";

interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string | null;
}

async function fetchGoals(): Promise<Goal[]> {
  const res = await fetch("/api/savings-goals");
  if (!res.ok) throw new Error();
  const body = await res.json();
  return body.goals;
}

function ContributeButton({ goalId, onDone }: { goalId: string; onDone: (goal: Goal) => void }) {
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/savings-goals/${goalId}/contribute`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount) }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: ({ goal }) => {
      onDone(goal);
      setAmount("");
      setOpen(false);
      toast.success("Added to savings");
    },
    onError: () => toast.error("Couldn't save that."),
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size="sm" variant="outline" className="h-7 text-xs">
          Add ipon
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-56">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (Number(amount) !== 0) mutation.mutate();
          }}
          className="space-y-2"
        >
          <Label className="text-xs">Amount (negative to withdraw)</Label>
          <Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          <Button type="submit" size="sm" className="w-full" disabled={!amount || Number(amount) === 0 || mutation.isPending}>
            {mutation.isPending ? "Saving..." : "Add"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function SavingsGoalsCard() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const { deleteWithUndo } = useUndoableDelete();

  const { data: goals = [] } = useQuery({ queryKey: ["savings-goals"], queryFn: fetchGoals });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/savings-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          targetAmount: Number(target),
          targetDate: targetDate || null,
        }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: ({ goal }) => {
      queryClient.setQueryData<Goal[]>(["savings-goals"], (old = []) => [
        ...old,
        { id: goal.id, name: goal.name, targetAmount: Number(goal.targetAmount), currentAmount: 0, targetDate: goal.targetDate },
      ]);
      setName("");
      setTarget("");
      setTargetDate("");
      setOpen(false);
      toast.success("Goal created");
    },
    onError: () => toast.error("Couldn't create that goal."),
  });

  function handleContribution(updated: Goal) {
    queryClient.setQueryData<Goal[]>(["savings-goals"], (old = []) =>
      old.map((g) => (g.id === updated.id ? { ...g, currentAmount: updated.currentAmount } : g)),
    );
  }

  function handleDelete(id: string) {
    const index = goals.findIndex((g) => g.id === id);
    const goal = goals[index];
    if (!goal) return;

    deleteWithUndo({
      id,
      label: "Goal deleted",
      onRemoveLocal: () => queryClient.setQueryData<Goal[]>(["savings-goals"], (old = []) => old.filter((g) => g.id !== id)),
      onRestoreLocal: () =>
        queryClient.setQueryData<Goal[]>(["savings-goals"], (old = []) => {
          const next = [...old];
          next.splice(index, 0, goal);
          return next;
        }),
      onCommit: async () => {
        const res = await fetch(`/api/savings-goals/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
      },
    });
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 text-base font-semibold text-foreground">
          <PiggyBank className="h-3.5 w-3.5" /> Savings Goals
        </h2>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm">
              <Plus className="h-3.5 w-3.5" /> New goal
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-72">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() && Number(target) > 0) createMutation.mutate();
              }}
              className="space-y-3"
            >
              <div className="space-y-1.5">
                <Label>Goal</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emergency fund" autoFocus />
              </div>
              <div className="space-y-1.5">
                <Label>Target amount</Label>
                <Input type="number" min="0" step="0.01" value={target} onChange={(e) => setTarget(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Target date (optional)</Label>
                <Input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
              </div>
              <Button type="submit" size="sm" className="w-full" disabled={!name.trim() || !(Number(target) > 0) || createMutation.isPending}>
                {createMutation.isPending ? "Creating..." : "Create goal"}
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>

      {goals.length === 0 ? (
        <p className="py-4 text-center text-xs text-muted-foreground">No savings goals yet.</p>
      ) : (
        <div className="flex flex-col gap-3">
          {goals.map((g) => {
            const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
            const isDone = g.currentAmount >= g.targetAmount;
            return (
              <div key={g.id} className="group rounded-lg border border-border p-3">
                <div className="mb-1 flex items-center justify-between">
                  <span className="text-sm font-medium">{g.name}</span>
                  <button
                    onClick={() => handleDelete(g.id)}
                    className="text-muted-foreground opacity-100 sm:opacity-0 hover:text-destructive sm:group-hover:opacity-100"
                    aria-label="Delete goal"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                  <span>
                    ₱{g.currentAmount.toLocaleString()} / ₱{g.targetAmount.toLocaleString()}
                    {g.targetDate && ` · by ${format(new Date(g.targetDate), "MMM d, yyyy")}`}
                  </span>
                  <span>{pct.toFixed(0)}%</span>
                </div>
                <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={cn("h-full rounded-full", isDone ? "bg-success" : "bg-time")}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                {!isDone && <ContributeButton goalId={g.id} onDone={handleContribution} />}
                {isDone && <span className="text-xs font-medium text-success">Goal reached 🎉</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
