"use client";

import { DndContext, type DragEndEvent, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { getMonthGridDays, dateKey } from "@/utils/date";
import { DayCell } from "@/features/calendar/day-cell";
import type { CalendarDaySummary } from "@/types/calendar";

const WEEKDAY_HEADERS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface MonthViewProps {
  anchor: Date;
  days: Record<string, CalendarDaySummary>;
  highlightedIds: Set<string>;
}

export function MonthView({ anchor, days, highlightedIds }: MonthViewProps) {
  const grid = getMonthGridDays(anchor);
  const queryClient = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const moveMutation = useMutation({
    mutationFn: async (vars: { kind: "schedule" | "activity"; id: string; newDate: string }) => {
      const res = await fetch("/api/calendar/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(vars), // newDate is already a plain "yyyy-MM-dd" string
      });
      if (!res.ok) throw new Error("Failed to move");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar-range"] });
    },
    onError: () => toast.error("Couldn't move that item — try again."),
  });

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over) return;

    const [kind, id] = String(active.id).split(":") as ["schedule" | "activity", string];
    const newDate = String(over.id); // already a plain "yyyy-MM-dd" from the day cell's droppable id
    const originDate = String((active.data.current as { date?: string } | undefined)?.date);

    if (newDate === originDate) return;
    moveMutation.mutate({ kind, id, newDate });
  }

  return (
    <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
      <div className="overflow-hidden rounded-xl border border-border">
        <div className="grid grid-cols-7 border-b border-border bg-secondary/60">
          {WEEKDAY_HEADERS.map((label) => (
            <div key={label} className="px-2 py-2 text-center text-xs font-medium text-muted-foreground lg:py-3 lg:text-sm">
              {label}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((date) => {
            const key = dateKey(date);
            return (
              <DayCell
                key={key}
                date={date}
                monthAnchor={anchor}
                summary={days[key]}
                highlightedIds={highlightedIds}
              />
            );
          })}
        </div>
      </div>
    </DndContext>
  );
}
