"use client";

import { useState, useTransition, type TransitionStartFunction } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { resolveBlockerAction } from "@/lib/actions/blockers";
import type { Blocker } from "@/types/domain";

function ResolveBlockerDialogBody({
  pending,
  startTransition,
  blocker,
  onOpenChange,
}: {
  pending: boolean;
  startTransition: TransitionStartFunction;
  blocker: Blocker;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setError("Describe how the blocker was resolved.");
      return;
    }
    startTransition(async () => {
      const result = await resolveBlockerAction({ blocker_id: blocker.id, resolution_notes: notes });
      if (!result.ok) {
        setError(result.fieldErrors?.resolution_notes ?? result.error);
        return;
      }
      toast.success(result.message);
      onOpenChange(false);
    });
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Resolve blocker</DialogTitle>
        <DialogDescription>{blocker.title}</DialogDescription>
      </DialogHeader>
      <form id="resolve-form" onSubmit={submit} noValidate>
        <FormField id="resolution-notes" label="Resolution notes" required error={error ?? undefined}>
          <Textarea
            id="resolution-notes"
            autoFocus
            rows={4}
            value={notes}
            aria-invalid={!!error || undefined}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="What was done to unblock the onboarding?"
          />
        </FormField>
      </form>
      <DialogFooter>
        <Button variant="outline" type="button" onClick={() => onOpenChange(false)} disabled={pending}>
          Cancel
        </Button>
        <Button type="submit" form="resolve-form" disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Mark resolved
        </Button>
      </DialogFooter>
    </>
  );
}

/** The form mounts only while open, so every opening starts from fresh values. */
export function ResolveBlockerDialog(props: { blocker: Blocker; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [pending, startTransition] = useTransition();
  return (
    <Dialog open={props.open} onOpenChange={(o) => !pending && props.onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg">
        {props.open && <ResolveBlockerDialogBody {...props} pending={pending} startTransition={startTransition} />}
      </DialogContent>
    </Dialog>
  );
}
