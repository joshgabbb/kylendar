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
import { GripVertical, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useUndoableDelete } from "@/hooks/use-undoable-delete";
import type { TaskSummary } from "@/types/calendar";

interface ChecklistProps {
  plannerDayId: string;
  initialTasks: TaskSummary[];
}

const PRIORITY_LABELS = ["None", "Low", "Med", "High"];
const PRIORITY_COLORS = ["bg-secondary text-muted-foreground", "bg-time-subtle text-time", "bg-warning/15 text-warning", "bg-destructive/15 text-destructive"];

function SortableTaskRow({
  task,
  onToggle,
  onDelete,
  onCyclePriority,
}: {
  task: TaskSummary;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  onCyclePriority: (id: string, next: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group flex items-center gap-2 rounded-lg border border-border bg-card px-2 py-2",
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

      <button
        onClick={() => onToggle(task.id)}
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
          task.isCompleted ? "border-primary bg-primary" : "border-input",
        )}
        aria-label={task.isCompleted ? "Mark incomplete" : "Mark complete"}
      >
        {task.isCompleted && <span className="h-1.5 w-1.5 rounded-sm bg-primary-foreground" />}
      </button>

      <span className={cn("flex-1 text-sm", task.isCompleted && "text-muted-foreground line-through")}>
        {task.title}
      </span>

      <button
        onClick={() => onCyclePriority(task.id, (task.priority + 1) % 4)}
        className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", PRIORITY_COLORS[task.priority])}
      >
        {PRIORITY_LABELS[task.priority]}
      </button>

      <button
        onClick={() => onDelete(task.id)}
        className="text-muted-foreground opacity-100 sm:opacity-0 hover:text-destructive sm:group-hover:opacity-100"
        aria-label="Delete task"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

export function Checklist({ plannerDayId, initialTasks }: ChecklistProps) {
  const [tasks, setTasks] = useState(initialTasks);
  const [newTitle, setNewTitle] = useState("");
  const queryClient = useQueryClient();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["calendar-range"] });

  const createMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await fetch("/api/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plannerDayId, title }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: ({ task }) => {
      setTasks((prev) => [...prev, { id: task.id, title: task.title, isCompleted: false, priority: 0, sortOrder: prev.length }]);
      setNewTitle("");
      invalidate();
    },
    onError: () => toast.error("Couldn't add that task."),
  });

  const toggleMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle" }),
      });
      if (!res.ok) throw new Error();
    },
    onError: () => toast.error("Couldn't update that task."),
    onSettled: invalidate,
  });

  const priorityMutation = useMutation({
    mutationFn: async ({ id, priority }: { id: string; priority: number }) => {
      const res = await fetch(`/api/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priority }),
      });
      if (!res.ok) throw new Error();
    },
    onError: () => toast.error("Couldn't update priority."),
  });

  const deleteWithUndo = useUndoableDelete().deleteWithUndo;

  const reorderMutation = useMutation({
    mutationFn: async (orderedIds: string[]) => {
      const res = await fetch("/api/tasks/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderedIds }),
      });
      if (!res.ok) throw new Error();
    },
  });

  function handleToggle(id: string) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, isCompleted: !t.isCompleted } : t)));
    toggleMutation.mutate(id);
  }

  function handleCyclePriority(id: string, next: number) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, priority: next } : t)));
    priorityMutation.mutate({ id, priority: next });
  }

  function handleDelete(id: string) {
    const index = tasks.findIndex((t) => t.id === id);
    const task = tasks[index];
    if (!task) return;

    deleteWithUndo({
      id,
      label: "Task deleted",
      onRemoveLocal: () => setTasks((prev) => prev.filter((t) => t.id !== id)),
      onRestoreLocal: () =>
        setTasks((prev) => {
          const next = [...prev];
          next.splice(index, 0, task);
          return next;
        }),
      onCommit: async () => {
        const res = await fetch(`/api/tasks/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error();
        invalidate();
      },
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setTasks((prev) => {
      const oldIndex = prev.findIndex((t) => t.id === active.id);
      const newIndex = prev.findIndex((t) => t.id === over.id);
      const reordered = arrayMove(prev, oldIndex, newIndex);
      reorderMutation.mutate(reordered.map((t) => t.id));
      return reordered;
    });
  }

  const completedCount = tasks.filter((t) => t.isCompleted).length;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-foreground">Checklist</h2>
        {tasks.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {completedCount}/{tasks.length} done
          </span>
        )}
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-1.5">
            {tasks.map((task) => (
              <SortableTaskRow
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onDelete={handleDelete}
                onCyclePriority={handleCyclePriority}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newTitle.trim()) createMutation.mutate(newTitle.trim());
        }}
        className="flex items-center gap-2 pt-1"
      >
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Add a task..."
          className="h-9"
        />
        <Button type="submit" size="icon" variant="outline" className="h-9 w-9 shrink-0" disabled={!newTitle.trim()}>
          <Plus className="h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
