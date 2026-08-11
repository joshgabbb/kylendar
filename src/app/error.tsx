"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Error</p>
      <h1 className="font-display text-3xl">Something went wrong</h1>
      <p className="max-w-sm text-sm text-muted-foreground">
        That&apos;s on us, not you. Try again, and if it keeps happening let us know what you were doing.
      </p>
      <Button className="mt-2" onClick={reset}>
        Try again
      </Button>
    </main>
  );
}
