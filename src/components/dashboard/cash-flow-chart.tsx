"use client";

import { BarChart3 } from "lucide-react";
import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatCompactIDR, formatIDR } from "@/lib/format";
import type { MonthlyCashFlowPoint } from "@/lib/queries/analytics";

interface TooltipPayloadEntry {
  dataKey?: string;
  value?: number;
  payload?: MonthlyCashFlowPoint;
}

interface CustomTooltipProps {
  active?: boolean;
  label?: string;
  payload?: TooltipPayloadEntry[];
}

function CashFlowTooltip({ active, label, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const point = payload[0]?.payload;
  if (!point) {
    return null;
  }

  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2.5 text-xs shadow-md">
      <p className="mb-1.5 font-semibold text-foreground">{label}</p>
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-6">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-emerald-500" />
            Income
          </span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatIDR(point.income)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-6">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-rose-500" />
            Expense
          </span>
          <span className="font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
            {formatIDR(point.expense)}
          </span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-6 border-t border-border pt-1">
          <span className="text-muted-foreground">Net</span>
          <span className="font-semibold text-foreground tabular-nums">
            {point.net >= 0 ? "+" : ""}
            {formatIDR(point.net)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function CashFlowChart({ data }: { data: MonthlyCashFlowPoint[] }) {
  const hasAnyActivity = useMemo(
    () => data.some((d) => d.income > 0 || d.expense > 0),
    [data]
  );

  return (
    <Card className="h-full">
      <CardHeader className="flex flex-col gap-2 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between sm:pb-4">
        <div>
          <CardTitle className="text-base font-semibold">
            Monthly Cash Flow
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Income vs. expenses over the last {data.length} months (transfers
            excluded)
          </CardDescription>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-xs bg-emerald-500" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-xs bg-rose-500" />
            Expense
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {!hasAnyActivity ? (
          <div className="flex h-[220px] flex-col items-center justify-center rounded-lg border border-dashed border-border px-4 text-center sm:h-[280px]">
            <div className="mb-2 flex size-10 items-center justify-center rounded-full bg-muted">
              <BarChart3 className="size-5 text-muted-foreground" />
            </div>
            <p className="text-sm font-medium">No cash flow data yet</p>
            <p className="mt-1 max-w-xs text-xs text-muted-foreground">
              Add income and expense transactions to visualize your monthly cash
              flow.
            </p>
          </div>
        ) : (
          <div className="h-[220px] w-full sm:h-[280px]">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={data}
                margin={{ top: 8, right: 6, left: -4, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  className="stroke-border"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  className="fill-muted-foreground"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={10}
                  width={58}
                  tickFormatter={(value: number) => formatCompactIDR(value)}
                  className="fill-muted-foreground"
                />
                <Tooltip
                  cursor={{ fill: "currentColor", opacity: 0.05 }}
                  content={<CashFlowTooltip />}
                />
                <Bar
                  dataKey="income"
                  name="Income"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
                <Bar
                  dataKey="expense"
                  name="Expense"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={28}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
