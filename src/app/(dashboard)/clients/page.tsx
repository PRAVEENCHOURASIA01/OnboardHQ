import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { listClients, listManagers } from "@/lib/services/clients";
import { clientListQuerySchema } from "@/lib/validations/client";
import { PageHeader } from "@/components/shared/page-header";
import { ClientsTable } from "@/components/clients/clients-table";
import { NewClientButton } from "@/components/clients/new-client-button";

export const metadata: Metadata = { title: "Clients" };

export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const query = clientListQuerySchema.parse({
    q: one(raw.q) ?? "",
    status: one(raw.status) === "all" ? "" : (one(raw.status) ?? ""),
    manager: one(raw.manager) === "all" ? "" : (one(raw.manager) ?? ""),
    sort: one(raw.sort),
    dir: one(raw.dir),
    page: one(raw.page),
  });

  const [user, result, managers] = await Promise.all([requireUser(), listClients(query), listManagers()]);

  return (
    <div className="grid grid-cols-1 gap-5">
      <PageHeader
        title="Clients"
        description={`${result.total} ${result.total === 1 ? "brand" : "brands"}${query.q || query.status || query.manager ? " match your filters" : " in onboarding"}`}
        actions={<NewClientButton managers={managers} currentUserId={user.id} />}
      />
      <ClientsTable result={result} managers={managers} query={query} />
    </div>
  );
}
