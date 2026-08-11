"use client";

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useBudgetSummary } from "@/features/budget/budget-summary";
import type { BudgetSummary } from "@/services/budget";

interface BudgetPieChartProps {
  activityId: string;
  initialSummary: BudgetSummary;
}

// A small rotating palette so charts stay legible past the design system's
// two semantic accents (cobalt/gold) once there are more than 2 categories.
const PALETTE = [
  "hsl(var(--money))",
  "hsl(var(--time))",
  "hsl(38 70% 65%)",
  "hsl(226 40% 70%)",
  "hsl(152 55% 45%)",
  "hsl(4 65% 60%)",
];

export function BudgetPieChart({ activityId, initialSummary }: BudgetPieChartProps) {
  const { data: summary } = useBudgetSummary(activityId, initialSummary);
  const s = summary ?? initialSummary;

  const data = s.categories
    .filter((c) => c.spentAmount > 0)
    .map((c) => ({ name: c.name, value: c.spentAmount }));

  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
        No paid expenses yet — the chart fills in as you log spending.
      </div>
    );
  }

  return (
    <div className="h-56 rounded-xl border border-border p-2">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={2}>
            {data.map((entry, index) => (
              <Cell key={entry.name} fill={PALETTE[index % PALETTE.length]} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => [`${s.currency} ${value.toLocaleString()}`, "Spent"]}
            contentStyle={{
              borderRadius: 8,
              border: "1px solid hsl(var(--border))",
              fontSize: 12,
              backgroundColor: "hsl(var(--popover))",
            }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
