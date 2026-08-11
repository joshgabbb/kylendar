"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
  closestCenter,
} from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy, useSortable, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Repeat, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { QuickAddPopover } from "@/features/calendar/quick-add-popover";
import { Button } from "@/components/ui/button";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import type { ScheduleBlockSummary } from "@/types/calendar";

interface ScheduleListProps {
  date: Date;
  plannerDayId: string;
  initialBlocks: ScheduleBlockSummary[];
}

function SortableBlockRow({
  block,
  onDelete,
}: {
  block: ScheduleBlockSummary;
  onDelete: (id: string) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group flex items-center gap-3 rounded-lg border border-l-4 border-border border-l-time bg-card px-2 py-2.5",
        isDragging && "opacity-50 shadow-lg",
      )}
    >
      <button
        {...attributes}
        {...listeners}
        style={{ touchAction: "none" }}
        className="cursor-grab text-muted-foreground opacity-100 sm:opacity-0 sm:group-hover:opacity-100"
        aria-label="Reorder"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <span className="w-20 shrink-0 font-mono text-xs text-muted-foreground">
        {format(new Date(block.startTime), "h:mm a")}
      </span>

      <span className="flex-1 text-sm font-medium">{block.title}</span>

      {block.isRecurring && <Repeat className="h-3.5 w-3.5 text-muted-foreground" aria-label="Repeats" />}

      <button
        onClick={() => onDelete(block.id)}
        className="text-muted-foreground opacity-100 sm:opacity-0 hover:text-destructive sm:group-hover:opacity-100"
        aria-label="Delete"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function ScheduleList({ date, plannerDayId, initialBlocks }: ScheduleListProps) {
  const [blocks, setBlocks] = useState(
    [...initialBlocks].sort((a, b) => a.startTime.localeCompare(b.startTime)),
  );
  const queryClient = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["calendar-range"] });

  const deleteWithUndo = useUndoableDelete().deleteWithUndo;

  const reorderMutation = useMutation({
    mutationFn: async (orderedIds: string[]) => {
      const res = await fetch("/api/schedule/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plannerDayId, orderedIds }),
      });
      if (!res.ok) throw new Error();
    },
  });

  function handleDelete(id: string) {
    const index = blocks.findIndex((b) => b.id === id);
    const block = blocks[index];
    if (!block) return;

    deleteWithUndo({
      id,
      label: "Schedule block deleted",
      onRemoveLocal: () => setBlocks((prev) => prev.filter((b) => b.id !== id)),
      onRestoreLocal: () =>
        setBlocks((prev) => {
          const next = [...prev];
          next.splice(index, 0, block);
          return next;
        }),
      onCommit: async () => {
        const res = await fetch(`/api/schedule/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        invalidate();
      },
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setBlocks((prev) => {
      const oldIndex = prev.findIndex((b) => b.id === active.id);
      const newIndex = prev.findIndex((b) => b.id === over.id);
      const reordered = arrayMove(prev, oldIndex, newIndex);
      reorderMutation.mutate(reordered.map((b) => b.id));
      return reordered;
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Schedule</h2>
        <QuickAddPopover date={date}>
          <Button variant="outline" size="sm">
            Add block
          </Button>
        </QuickAddPopover>
      </div>

      {blocks.length === 0 && (
        <p className="rounded-lg border border-dashed border-border py-6 text-center text-xs text-muted-foreground">
          No time blocks yet.
        </p>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={blocks.map((b) => b.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-1.5">
            {blocks.map((block) => (
              <SortableBlockRow key={block.id} block={block} onDelete={handleDelete} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
