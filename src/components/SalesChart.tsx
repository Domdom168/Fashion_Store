import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { type DailySale } from "../services/saleService";
interface SalesChartProps {
  data: DailySale[];
  loading?: boolean;
  title?: string;
  granularity?: "daily" | "monthly" | "annual";
}
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload: { orders: number };
  }>;
  label?: string;
}
const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div className="custom-tooltip">
        <p className="tooltip-title">{label}</p>
        <div className="tooltip-row">
          <span className="tooltip-label">Revenue:</span>
          <span className="tooltip-value">${payload[0].value?.toFixed(2)}</span>
        </div>
        <div className="tooltip-row">
          <span className="tooltip-label">Orders:</span>
          <span className="tooltip-value">{payload[0].payload.orders}</span>
        </div>
      </div>
    );
  }

  return null;
};

const SalesChart: React.FC<SalesChartProps> = ({
  data,
  loading = false,
  title = "Daily Sales (Last 30 Days)",
  granularity = "daily",
}) => {
  if (loading) {
    return (
      <div className="sales-chart-loading">
        <div className="sales-chart-loading-spinner"></div>
        <span className="sales-chart-loading-text">Loading chart...</span>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="sales-chart-empty">
        <p>No sales data available for the selected period.</p>
      </div>
    );
  }

  // Prepare display data based on requested granularity
  let formattedData = [] as Array<DailySale & { displayDate: string }>;

  if (granularity === "annual") {
    // Aggregate daily data into months
    const map = new Map<
      string,
      { date: string; revenue: number; orders: number }
    >();
    data.forEach((item) => {
      const d = new Date(item.date);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = map.get(key) || { date: key, revenue: 0, orders: 0 };
      entry.revenue += item.revenue || 0;
      entry.orders += item.orders || 0;
      map.set(key, entry);
    });

    formattedData = Array.from(map.values()).map((it) => ({
      date: it.date,
      revenue: it.revenue,
      orders: it.orders,
      displayDate: new Date(it.date + "-01").toLocaleDateString(undefined, {
        month: "short",
        year: "numeric",
      }),
    })) as Array<DailySale & { displayDate: string }>;
  } else {
    formattedData = data.map((item) => ({
      ...item,
      displayDate: new Date(item.date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
    }));
  }

  return (
    <div className="sales-chart-card">
      <div className="sales-chart-header">
        <h3 className="sales-chart-title">{title}</h3>
      </div>

      <div className="sales-chart-area">
        <ResponsiveContainer width="100%" height={360}>
          <BarChart
            data={formattedData}
            margin={{ top: 20, right: 20, left: 0, bottom: 10 }}
          >
            <defs>
              <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="10%" stopColor="#7c3aed" stopOpacity={0.95} />
                <stop offset="90%" stopColor="#c4b5fd" stopOpacity={0.25} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="4 4"
              stroke="#d1d5db"
              vertical={false}
            />
            <XAxis
              dataKey="displayDate"
              stroke="#475569"
              tick={{ fontSize: 12, fill: "#475569" }}
              axisLine={false}
              tickLine={false}
              padding={{ left: 20, right: 20 }}
            />
            <YAxis
              tickFormatter={(value) => `$${value.toLocaleString()}`}
              stroke="#475569"
              tick={{ fontSize: 12, fill: "#475569" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: "rgba(124, 58, 237, 0.08)" }}
            />
            <Bar
              dataKey="revenue"
              name="Revenue"
              fill="url(#revenueGradient)"
              radius={[12, 12, 2, 2]}
              barSize={granularity === "annual" ? 24 : 34}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="sales-chart-legend">
        <span className="legend-dot"></span>
        <span>Revenue</span>
      </div>
    </div>
  );
};

export default SalesChart;
