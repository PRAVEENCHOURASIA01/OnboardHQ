/**
 * Onboarding status workflow.
 *
 * The database (`public.is_valid_status_transition`) is the authority and
 * rejects invalid changes; this module mirrors the same rules so the UI only
 * offers valid moves. An integration test asserts both sides agree.
 */
export const CLIENT_STATUSES = ["new", "requirements_pending", "setup_in_progress", "testing", "completed", "on_hold"] as const;
export type ClientStatus = (typeof CLIENT_STATUSES)[number];

export const STATUS_LABELS: Record<ClientStatus, string> = {
  new: "New",
  requirements_pending: "Requirements Pending",
  setup_in_progress: "Setup In Progress",
  testing: "Testing",
  completed: "Completed",
  on_hold: "On Hold",
};

/** The happy path, in order. On Hold sits outside it. */
export const STATUS_PIPELINE: Exclude<ClientStatus, "on_hold">[] = [
  "new",
  "requirements_pending",
  "setup_in_progress",
  "testing",
  "completed",
];

const TRANSITIONS: Record<ClientStatus, readonly ClientStatus[]> = {
  new: ["requirements_pending", "on_hold"],
  requirements_pending: ["setup_in_progress", "new", "on_hold"],
  setup_in_progress: ["testing", "requirements_pending", "on_hold"],
  testing: ["completed", "setup_in_progress", "on_hold"],
  completed: ["testing"],
  on_hold: ["new", "requirements_pending", "setup_in_progress", "testing"],
};

export function allowedTransitions(from: ClientStatus): readonly ClientStatus[] {
  return TRANSITIONS[from];
}

export function canTransition(from: ClientStatus, to: ClientStatus): boolean {
  return from === to || TRANSITIONS[from].includes(to);
}

export type TransitionKind = "advance" | "correct" | "hold" | "resume" | "reopen";

/** Describes a move so the UI can label it ("Move to Testing", "Put on hold"…). */
export function transitionKind(from: ClientStatus, to: ClientStatus): TransitionKind {
  if (to === "on_hold") return "hold";
  if (from === "on_hold") return "resume";
  if (from === "completed") return "reopen";
  return STATUS_PIPELINE.indexOf(to as never) > STATUS_PIPELINE.indexOf(from as never) ? "advance" : "correct";
}

export function isClientStatus(value: unknown): value is ClientStatus {
  return typeof value === "string" && (CLIENT_STATUSES as readonly string[]).includes(value);
}
