"use client";

import { forwardRef, useEffect, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { format, parseISO } from "date-fns";
import { Input } from "@/components/ui/input";

interface SearchResult {
  type: "activity" | "schedule" | "task";
  id: string;
  title: string;
  date: string;
}

async function fetchResults(q: string): Promise<SearchResult[]> {
  if (q.trim().length < 2) return [];
  const res = await fetch(`/api/calendar/search?q=${encodeURIComponent(q)}`);
  if (!res.ok) return [];
  const body = await res.json();
  return body.results;
}

export const CalendarSearch = forwardRef<HTMLInputElement>(function CalendarSearch(_, ref) {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const { data: results = [] } = useQuery({
    queryKey: ["calendar-search", debounced],
    queryFn: () => fetchResults(debounced),
    enabled: debounced.trim().length >= 2,
  });

  return (
    <div className="relative w-full max-w-xs">
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={ref}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={() => setIsOpen(true)}
        onBlur={() => setTimeout(() => setIsOpen(false), 150)}
        placeholder="Search  (press /)"
        className="h-9 pl-8 text-sm"
      />
      {isOpen && debounced.trim().length >= 2 && (
        <div className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-md">
          {results.length === 0 ? (
            <p className="px-3 py-3 text-xs text-muted-foreground">No matches</p>
          ) : (
            results.map((r) => (
              <Link
                key={`${r.type}:${r.id}`}
                href={`/day/${r.date}`}
                className="flex items-center justify-between px-3 py-2 text-sm hover:bg-secondary"
              >
                <span className="truncate">{r.title}</span>
                <span className="ml-2 shrink-0 text-xs text-muted-foreground">
                  {format(parseISO(r.date), "MMM d")}
                </span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
});
