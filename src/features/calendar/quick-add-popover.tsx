"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Repeat, Wallet } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { dateKey } from "@/utils/date";

interface QuickAddPopoverProps {
  date: Date;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export function QuickAddPopover({ date, children, open: controlledOpen, onOpenChange }: QuickAddPopoverProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const open = controlledOpen ?? uncontrolledOpen;
  const setOpen = onOpenChange ?? setUncontrolledOpen;

  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00");
  // What used to be a "Schedule block vs Activity" choice, exposed as
  // internal-model jargon, is now just: does this need budget tracking?
  // Under the hood it still creates a ScheduleBlock or an Activity+Budget —
  // the person just never has to know those are different things.
  const [trackBudget, setTrackBudget] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [byWeekday, setByWeekday] = useState<number[]>([]);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async () => {
      const [hoursStr, minutesStr] = time.split(":");
      const hours = Number(hoursStr ?? 0);
      const minutes = Number(minutesStr ?? 0);
      const startTime = new Date(date);
      startTime.setHours(hours, minutes, 0, 0);

      const res = await fetch("/api/calendar/quick-add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: trackBudget ? "activity" : "schedule",
          // Plain "yyyy-MM-dd", not a full timestamp — the server (which
          // runs in UTC on Vercel, not your local timezone) parses this
          // string directly rather than re-deriving a day from an instant,
          // so it can't land on the wrong date.
          date: dateKey(date),
          title,
          startTime: !trackBudget ? startTime.toISOString() : undefined,
          colorLabel: trackBudget ? "money" : "time",
          recurrence:
            !trackBudget && isRecurring
              ? { frequency: "WEEKLY", interval: 1, byWeekday, occurrenceCount: 12 }
              : null,
        }),
      });
      if (!res.ok) throw new Error("Failed to create");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar-range"] });
      toast.success(trackBudget ? "Activity added" : "Added to schedule");
      setTitle("");
      setIsRecurring(false);
      setByWeekday([]);
      setOpen(false);
    },
    onError: () => toast.error("Couldn't create that — try again."),
  });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {children ?? (
          <Button variant="ghost" size="icon" className="h-6 w-6">
            <Plus className="h-3.5 w-3.5" />
          </Button>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (title.trim()) mutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="space-y-1.5">
            <Label htmlFor="quick-add-title">What&apos;s happening?</Label>
            <Input
              id="quick-add-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Gym, Beach Trip, Dentist..."
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="quick-add-time">Time</Label>
            <Input id="quick-add-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>

          <button
            type="button"
            onClick={() => setTrackBudget((v) => !v)}
            className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
              trackBudget ? "border-money bg-money-subtle text-money" : "border-border text-muted-foreground"
            }`}
          >
            <Wallet className="h-3.5 w-3.5 shrink-0" />
            Track a budget for this
          </button>

          {!trackBudget && (
            <>
              <button
                type="button"
                onClick={() => setIsRecurring((v) => !v)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              >
                <Repeat className="h-3 w-3" />
                {isRecurring ? "Repeats weekly" : "Make it repeat weekly"}
              </button>

              {isRecurring && (
                <div className="flex gap-1">
                  {WEEKDAY_LABELS.map((label, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() =>
                        setByWeekday((prev) =>
                          prev.includes(i) ? prev.filter((d) => d !== i) : [...prev, i],
                        )
                      }
                      className={`h-7 w-7 rounded-full text-xs font-medium ${
                        byWeekday.includes(i)
                          ? "bg-time text-white"
                          : "bg-secondary text-muted-foreground"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          <Button
            type="submit"
            className="w-full"
            size="sm"
            disabled={!title.trim() || mutation.isPending || (isRecurring && byWeekday.length === 0)}
          >
            {mutation.isPending ? "Adding..." : "Add"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
