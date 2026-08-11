"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { X, Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export interface ParticipantRow {
  id: string;
  name: string;
  email: string | null;
}

export function Participants({ activityId, initial }: { activityId: string; initial: ParticipantRow[] }) {
  const [participants, setParticipants] = useState(initial);
  const [name, setName] = useState("");

  const addMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityId, name }),
      });
      if (!res.ok) throw new Error();
      return res.json();
    },
    onSuccess: ({ participant }) => {
      setParticipants((prev) => [...prev, participant]);
      setName("");
    },
    onError: () => toast.error("Couldn't add that participant."),
  });

  const removeMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/participants/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
    },
    onError: () => toast.error("Couldn't remove that participant."),
  });

  function handleRemove(id: string) {
    setParticipants((prev) => prev.filter((p) => p.id !== id));
    removeMutation.mutate(id);
  }

  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-base font-semibold text-foreground">Participants</h2>
      <div className="flex flex-wrap gap-1.5">
        {participants.map((p) => (
          <span key={p.id} className="flex items-center gap-1 rounded-full bg-secondary py-1 pl-3 pr-1.5 text-xs">
            {p.name}
            <button onClick={() => handleRemove(p.id)} aria-label={`Remove ${p.name}`}>
              <X className="h-3 w-3 text-muted-foreground hover:text-destructive" />
            </button>
          </span>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) addMutation.mutate();
        }}
        className="flex gap-2"
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Add a person" className="h-8 text-sm" />
        <Button type="submit" size="icon" variant="outline" className="h-8 w-8 shrink-0" disabled={!name.trim()}>
          <Plus className="h-3.5 w-3.5" />
        </Button>
      </form>
    </div>
  );
}
