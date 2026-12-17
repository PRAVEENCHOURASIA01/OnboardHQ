"use client";

import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CLIENT_STATUSES, STATUS_LABELS, type ClientStatus } from "@/lib/domain/status";
import { AXIS, SERIES } from "./chart-theme";
import { ChartTooltip } from "./chart-tooltip";
import { ChartDataTable } from "./chart-data-table";

/** One series (client count) per status, in workflow order. No legend needed. */
export function StatusChart({ pipeline }: { pipeline: Record<ClientStatus, number> }) {
  const rows = CLIENT_STATUSES.map((s) => ({ status: STATUS_LABELS[s], clients: pipeline[s] }));
  return (
    <div>
      <div className="px-2 pt-4 pb-2" style={{ height: 260 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} layout="vertical" margin={{ top: 0, right: 32, left: 8, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid horizontal={false} stroke={AXIS.grid} />
            <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS.tick} />
            <YAxis type="category" dataKey="status" tickLine={false} axisLine={false} tick={AXIS.tick} width={140} />
            <Tooltip
              cursor={{ fill: "rgba(79,70,229,0.06)" }}
              content={(props) => <ChartTooltip active={props.active} payload={props.payload as never} label={props.label as string} />}
            />
            <Bar dataKey="clients" name="Clients" fill={SERIES.active} radius={[0, 4, 4, 0]} maxBarSize={22}>
              <LabelList dataKey="clients" position="right" className="fill-foreground text-xs tabular-nums" />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Clients by onboarding status"
        columns={["Status", "Clients"]}
        rows={rows.map((r) => [r.status, r.clients])}
      />
    </div>
  );
}
