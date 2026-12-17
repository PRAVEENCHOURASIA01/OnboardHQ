"use client";

import { useState, useTransition } from "react";
import { Loader2, StickyNote, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/empty-state";
import { addNoteAction, deleteNoteAction } from "@/lib/actions/notes";
import type { Note } from "@/types/domain";
import { TimeAgo } from "@/components/shared/time";

export function NotesPanel({ clientId, notes, currentUserId }: { clientId: string; notes: Note[]; currentUserId: string }) {
  const [content, setContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [deleting, startDelete] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) {
      setError("Write a note first.");
      return;
    }
    setError(null);
    startTransition(async () => {
      const result = await addNoteAction({ client_id: clientId, content });
      if (!result.ok) {
        setError(result.fieldErrors?.content ?? result.error);
        return;
      }
      setContent("");
      toast.success(result.message);
    });
  };

  return (
    <div>
      <form onSubmit={submit} className="grid gap-2 border-b p-4" noValidate>
        <label htmlFor="note-content" className="sr-only">
          New internal note
        </label>
        <Textarea
          id="note-content"
          rows={3}
          value={content}
          aria-invalid={!!error || undefined}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Add an internal note (only visible to the onboarding team)…"
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-destructive text-xs" role={error ? "alert" : undefined}>
            {error ?? ""}
          </p>
          <Button type="submit" size="sm" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            Add note
          </Button>
        </div>
      </form>
      {notes.length === 0 ? (
        <EmptyState
          compact
          icon={StickyNote}
          title="No notes yet"
          description="Capture context the next person on this account should know."
        />
      ) : (
        <ul className="divide-y">
          {notes.map((n) => (
            <li key={n.id} className="group px-4 py-3">
              <p className="text-foreground text-sm whitespace-pre-wrap">{n.content}</p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-muted-foreground text-xs">
                  {n.author?.full_name ?? "Former member"} · <TimeAgo value={n.created_at} />
                </p>
                {n.author_id === currentUserId && (
                  <Button
                    variant="ghost"
                    size="icon-xs"
                    aria-label="Delete note"
                    disabled={deleting}
                    className="opacity-60 group-hover:opacity-100"
                    onClick={() =>
                      startDelete(async () => {
                        const r = await deleteNoteAction(n.id);
                        if (r.ok) toast.success(r.message);
                        else toast.error(r.error);
                      })
                    }
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
