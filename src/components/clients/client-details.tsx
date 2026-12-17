import { Globe, Mail, Phone, User } from "lucide-react";
import { ProgressBar } from "@/components/shared/progress-bar";
import { formatDate, todayISO } from "@/lib/dates";
import type { ClientRow } from "@/types/domain";
import { LocalDate } from "@/components/shared/time";

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <dt className="text-muted-foreground shrink-0">{label}</dt>
      <dd className="text-foreground min-w-0 text-right">{children}</dd>
    </div>
  );
}

export function ClientDetails({ client }: { client: ClientRow }) {
  const late =
    client.onboarding_status !== "completed" && client.target_completion_date !== null && client.target_completion_date < todayISO();
  return (
    <div className="p-4">
      <div className="bg-muted/50 mb-4 rounded-lg p-3">
        <div className="mb-1.5 flex items-center justify-between text-xs">
          <span className="text-muted-foreground font-medium">Onboarding progress</span>
          <span className="text-muted-foreground tabular-nums">
            {client.completed_stages}/{client.total_stages} stages
          </span>
        </div>
        <ProgressBar value={client.progress} />
      </div>
      <div className="mb-3 grid gap-2 text-sm">
        <p className="flex items-center gap-2">
          <User className="text-muted-foreground size-4" /> {client.contact_person}
        </p>
        <a href={`mailto:${client.email}`} className="hover:text-primary flex items-center gap-2">
          <Mail className="text-muted-foreground size-4" /> <span className="truncate">{client.email}</span>
        </a>
        {client.phone && (
          <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="hover:text-primary flex items-center gap-2">
            <Phone className="text-muted-foreground size-4" /> {client.phone}
          </a>
        )}
        {client.website && (
          <a href={client.website} target="_blank" rel="noopener noreferrer" className="hover:text-primary flex items-center gap-2">
            <Globe className="text-muted-foreground size-4" />{" "}
            <span className="truncate">{client.website.replace(/^https?:\/\//, "")}</span>
          </a>
        )}
      </div>
      <dl className="divide-y border-t">
        <Item label="Assigned manager">{client.manager_name ?? "Unassigned"}</Item>
        <Item label="Start date">{formatDate(client.start_date)}</Item>
        <Item label="Target completion">
          <span className={late ? "font-medium text-red-600" : undefined}>
            {formatDate(client.target_completion_date)}
            {late && " · overdue"}
          </span>
        </Item>
        {client.completed_at && (
          <Item label="Completed">
            <LocalDate value={client.completed_at} />
          </Item>
        )}
        <Item label="Added">
          <LocalDate value={client.created_at} />
        </Item>
      </dl>
      {client.notes && (
        <div className="bg-muted/30 mt-3 rounded-lg border p-3 text-sm">
          <p className="text-muted-foreground mb-1 text-xs font-medium">Client notes</p>
          <p className="whitespace-pre-wrap">{client.notes}</p>
        </div>
      )}
    </div>
  );
}
