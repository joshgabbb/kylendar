"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

export interface ActivityHeaderData {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string | null;
  endTime: string | null;
  status: "PLANNING" | "CONFIRMED" | "COMPLETED" | "CANCELLED";
  colorLabel: string | null;
}

const STATUS_OPTIONS = ["PLANNING", "CONFIRMED", "COMPLETED", "CANCELLED"] as const;

function toTimeInput(iso: string | null): string {
  if (!iso) return "";
  return format(new Date(iso), "HH:mm");
}

export function ActivityHeader({ initial }: { initial: ActivityHeaderData }) {
  const [data, setData] = useState(initial);
  const [isDirty, setIsDirty] = useState(false);

  const saveMutation = useMutation({
    mutationFn: async (patch: Partial<ActivityHeaderData>) => {
      const res = await fetch(`/api/activities/${initial.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error();
    },
    onSuccess: () => {
      setIsDirty(false);
      toast.success("Saved");
    },
    onError: () => toast.error("Couldn't save that change."),
  });

  function saveField<K extends keyof ActivityHeaderData>(key: K, value: ActivityHeaderData[K]) {
    saveMutation.mutate({ [key]: value } as Partial<ActivityHeaderData>);
  }

  function handleTimeChange(field: "startTime" | "endTime", timeStr: string) {
    if (!timeStr) {
      setData((d) => ({ ...d, [field]: null }));
      saveField(field, null);
      return;
    }
    const base = data[field] ? new Date(data[field]!) : new Date();
    const [hours, minutes] = timeStr.split(":").map(Number);
    base.setHours(hours ?? 0, minutes ?? 0, 0, 0);
    const iso = base.toISOString();
    setData((d) => ({ ...d, [field]: iso }));
    saveField(field, iso);
  }

  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
      <input
        value={data.title}
        onChange={(e) => {
          setData((d) => ({ ...d, title: e.target.value }));
          setIsDirty(true);
        }}
        onBlur={() => isDirty && saveField("title", data.title)}
        className="w-full bg-transparent font-display text-2xl outline-none"
        placeholder="Activity title"
      />

      <textarea
        value={data.description ?? ""}
        onChange={(e) => {
          setData((d) => ({ ...d, description: e.target.value }));
          setIsDirty(true);
        }}
        onBlur={() => isDirty && saveField("description", data.description)}
        className="mt-1 w-full resize-none bg-transparent text-sm text-muted-foreground outline-none"
        placeholder="Add a description..."
        rows={2}
      />

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <label className="text-xs text-muted-foreground">Location</label>
          <input
            value={data.location ?? ""}
            onChange={(e) => setData((d) => ({ ...d, location: e.target.value }))}
            onBlur={() => saveField("location", data.location)}
            className="block w-full border-b border-transparent bg-transparent py-1 text-sm outline-none focus:border-border"
            placeholder="—"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Start time</label>
          <input
            type="time"
            value={toTimeInput(data.startTime)}
            onChange={(e) => handleTimeChange("startTime", e.target.value)}
            className="block w-full border-b border-transparent bg-transparent py-1 text-sm outline-none focus:border-border"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">End time</label>
          <input
            type="time"
            value={toTimeInput(data.endTime)}
            onChange={(e) => handleTimeChange("endTime", e.target.value)}
            className="block w-full border-b border-transparent bg-transparent py-1 text-sm outline-none focus:border-border"
          />
        </div>
        <div>
          <label className="text-xs text-muted-foreground">Status</label>
          <select
            value={data.status}
            onChange={(e) => {
              const status = e.target.value as ActivityHeaderData["status"];
              setData((d) => ({ ...d, status }));
              saveField("status", status);
            }}
            className="block w-full border-b border-transparent bg-transparent py-1 text-sm outline-none focus:border-border"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s.charAt(0) + s.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Color</span>
        {(["time", "money"] as const).map((color) => (
          <button
            key={color}
            onClick={() => {
              setData((d) => ({ ...d, colorLabel: color }));
              saveField("colorLabel", color);
            }}
            className={cn(
              "h-5 w-5 rounded-full border-2",
              color === "time" ? "bg-time" : "bg-money",
              data.colorLabel === color ? "border-foreground" : "border-transparent",
            )}
            aria-label={color}
          />
        ))}
      </div>
    </div>
  );
}
