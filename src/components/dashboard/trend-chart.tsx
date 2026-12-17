"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format } from "date-fns";
import { AXIS, SERIES } from "./chart-theme";
import { ChartLegend, ChartTooltip } from "./chart-tooltip";
import { ChartDataTable } from "./chart-data-table";
import type { TrendPoint } from "@/lib/services/dashboard";

/**
 * Per month: clients active at month end vs onboardings completed in the month.
 * Both are client counts, so they share one axis.
 */
export function TrendChart({ data, height = 240 }: { data: TrendPoint[]; height?: number }) {
  const rows = data.map((d) => ({ ...d, label: format(new Date(`${d.month.slice(0, 10)}T00:00:00`), "MMM yy") }));
  return (
    <div>
      <div className="px-4 pt-3">
        <ChartLegend
          items={[
            { label: "Active at month end", color: SERIES.active },
            { label: "Completed in month", color: SERIES.completed },
          ]}
        />
      </div>
      <div className="px-2 pt-3 pb-2" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={AXIS.grid} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS.tick} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS.tick} width={40} />
            <Tooltip
              cursor={{ fill: "rgba(79,70,229,0.06)" }}
              content={(props) => <ChartTooltip active={props.active} payload={props.payload as never} label={props.label as string} />}
            />
            <Bar dataKey="active" name="Active" fill={SERIES.active} radius={[4, 4, 0, 0]} maxBarSize={28} />
            <Bar dataKey="completed" name="Completed" fill={SERIES.completed} radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Onboardings over time"
        columns={["Month", "Active at month end", "Completed in month"]}
        rows={rows.map((r) => [r.label, r.active, r.completed])}
      />
    </div>
  );
}
