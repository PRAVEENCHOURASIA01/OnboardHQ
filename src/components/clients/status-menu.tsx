"use client";

import { useTransition } from "react";
import { ArrowLeft, ArrowRight, ChevronDown, Loader2, PauseCircle, PlayCircle, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { allowedTransitions, STATUS_LABELS, transitionKind, type ClientStatus } from "@/lib/domain/status";
import { changeClientStatusAction } from "@/lib/actions/clients";

const KIND_META = {
  advance: { icon: ArrowRight, label: (to: ClientStatus) => `Move to ${STATUS_LABELS[to]}` },
  correct: { icon: ArrowLeft, label: (to: ClientStatus) => `Back to ${STATUS_LABELS[to]}` },
  hold: { icon: PauseCircle, label: () => "Put on hold" },
  resume: { icon: PlayCircle, label: (to: ClientStatus) => `Resume at ${STATUS_LABELS[to]}` },
  reopen: { icon: RotateCcw, label: (to: ClientStatus) => `Reopen to ${STATUS_LABELS[to]}` },
} as const;

/**
 * Only offers transitions the workflow allows. The database re-checks every
 * change (and that the checklist is complete before Completed).
 */
export function StatusMenu({ clientId, status, pendingStages }: { clientId: string; status: ClientStatus; pendingStages: number }) {
  const [pending, startTransition] = useTransition();
  const options = allowedTransitions(status);
  const forward = options.filter((t) => transitionKind(status, t) === "advance" || transitionKind(status, t) === "resume");
  const other = options.filter((t) => !forward.includes(t));

  const change = (to: ClientStatus) =>
    startTransition(async () => {
      const result = await changeClientStatusAction({ client_id: clientId, status: to });
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
    });

  const item = (to: ClientStatus) => {
    const kind = transitionKind(status, to);
    const { icon: Icon, label } = KIND_META[kind];
    const blocked = to === "completed" && pendingStages > 0;
    return (
      <DropdownMenuItem key={to} disabled={blocked} onClick={() => change(to)}>
        <Icon />
        <span className="flex flex-col">
          {label(to)}
          {blocked && <span className="text-muted-foreground text-xs">{pendingStages} checklist stage(s) still pending</span>}
        </span>
      </DropdownMenuItem>
    );
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button disabled={pending} />}>
        {pending ? <Loader2 className="animate-spin" /> : null}
        Update status <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuGroup>
          <DropdownMenuLabel>Current: {STATUS_LABELS[status]}</DropdownMenuLabel>
          {forward.map(item)}
        </DropdownMenuGroup>
        {other.length > 0 && forward.length > 0 && <DropdownMenuSeparator />}
        {other.map(item)}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
