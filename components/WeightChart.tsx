"use client";

import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";

export function WeightChart({ data }: { data: { date: string; lbs: number }[] }) {
  if (data.length < 2) {
    return (
      <p className="clay-card flex h-48 items-center justify-center p-4 text-center text-sm font-semibold text-muted-foreground">
        Log weight on a couple more days to see your trend 📈
      </p>
    );
  }

  return (
    <div className="clay-card h-48 w-full p-3">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <XAxis
            dataKey="date"
            tick={{ fontSize: 11, fill: "#8a7458" }}
            tickFormatter={(d: string) => d.slice(5)}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={["dataMin - 2", "dataMax + 2"]}
            tick={{ fontSize: 11, fill: "#8a7458" }}
            axisLine={false}
            tickLine={false}
            width={32}
          />
          <Tooltip
            formatter={(value) => [`${Number(value).toFixed(1)} lbs`, "Weight"]}
            labelFormatter={(d) => String(d)}
          />
          <Line type="monotone" dataKey="lbs" stroke="#ea7c3c" strokeWidth={3} dot={{ r: 4, fill: "#ea7c3c" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
