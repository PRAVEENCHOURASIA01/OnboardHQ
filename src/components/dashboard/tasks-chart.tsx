"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PRIORITY_LABELS, TASK_PRIORITIES, type TaskPriority } from "@/lib/domain/tasks";
import { AXIS, SERIES } from "./chart-theme";
import { ChartLegend, ChartTooltip } from "./chart-tooltip";
import { ChartDataTable } from "./chart-data-table";

/** Completed vs pending onboarding tasks, stacked per priority. */
export function TasksChart({ byPriority }: { byPriority: Record<TaskPriority, { completed: number; pending: number }> }) {
  const rows = [...TASK_PRIORITIES].reverse().map((p) => ({ priority: PRIORITY_LABELS[p], ...byPriority[p] }));
  return (
    <div>
      <div className="px-4 pt-3">
        <ChartLegend
          items={[
            { label: "Pending", color: SERIES.active },
            { label: "Completed", color: SERIES.completed },
          ]}
        />
      </div>
      <div className="px-2 pt-3 pb-2" style={{ height: 240 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} barCategoryGap="35%" margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke={AXIS.grid} />
            <XAxis dataKey="priority" tickLine={false} axisLine={false} tick={AXIS.tick} />
            <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS.tick} width={40} />
            <Tooltip
              cursor={{ fill: "rgba(79,70,229,0.06)" }}
              content={(props) => <ChartTooltip active={props.active} payload={props.payload as never} label={props.label as string} />}
            />
            <Bar dataKey="pending" name="Pending" stackId="t" fill={SERIES.active} stroke="#fff" strokeWidth={2} maxBarSize={44} />
            <Bar
              dataKey="completed"
              name="Completed"
              stackId="t"
              fill={SERIES.completed}
              stroke="#fff"
              strokeWidth={2}
              radius={[4, 4, 0, 0]}
              maxBarSize={44}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartDataTable
        caption="Tasks by priority"
        columns={["Priority", "Pending", "Completed"]}
        rows={rows.map((r) => [r.priority, r.pending, r.completed])}
      />
    </div>
  );
}
