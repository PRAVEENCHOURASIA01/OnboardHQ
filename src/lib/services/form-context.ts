import "server-only";
import { requireUser } from "@/lib/auth";
import { listClientOptions, listManagers } from "./clients";

/** Options every task/blocker form needs: clients, team members, current user. */
export async function getFormContext() {
  const [user, clients, managers] = await Promise.all([requireUser(), listClientOptions(), listManagers()]);
  return { clients, managers, currentUserId: user.id };
}
