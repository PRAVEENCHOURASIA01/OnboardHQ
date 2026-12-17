"use client";

import { useEffect } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="bg-card mx-auto flex max-w-md flex-col items-center rounded-xl border px-6 py-12 text-center shadow-xs">
      <div className="bg-destructive/10 mb-3 flex size-10 items-center justify-center rounded-lg">
        <AlertTriangle className="text-destructive size-5" />
      </div>
      <h2 className="text-base font-semibold">Something went wrong</h2>
      <p className="text-muted-foreground mt-1 text-sm">
        {error.message || "We couldn't load this page."} If this keeps happening, check your connection or try again shortly.
      </p>
      <Button className="mt-5" onClick={reset}>
        <RotateCcw /> Try again
      </Button>
    </div>
  );
}
