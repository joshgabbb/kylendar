"use client";

import { useDraggable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

interface DraggableChipProps {
  id: string;
  title: string;
  kind: "schedule" | "activity";
  date: string;
  highlighted?: boolean;
}

export function DraggableChip({ id, title, kind, date, highlighted }: DraggableChipProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id,
    data: { date },
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 20 }
    : undefined;

  return (
    <button
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={cn(
        "truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium leading-tight lg:px-2 lg:py-1 lg:text-xs",
        kind === "schedule" ? "bg-time-subtle text-time" : "bg-money-subtle text-money",
        isDragging && "opacity-50 shadow-lg",
        highlighted && "ring-2 ring-primary",
      )}
      title={title}
    >
      {title}
    </button>
  );
}
