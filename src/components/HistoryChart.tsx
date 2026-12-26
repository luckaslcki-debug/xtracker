"use client";

import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HistoryPoint } from "@/lib/types";

type Key = "kd" | "wins" | "rank";

export default function HistoryChart({ title, data, dataKey, color }: {
  title: string;
  data: HistoryPoint[];
  dataKey: Key;
  color: string;
}) {
  const points = data
    .filter((p) => typeof p[dataKey] === "number")
    .map((p) => ({ day: p.day.slice(5), value: p[dataKey] as number }));
  const first = points[0]?.value;
  const last = points[points.length - 1]?.value;
  const delta = first !== undefined && last !== undefined ? last - first : null;

  return (
    <div className="card p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        {delta !== null && (
          <span className={`text-xs font-medium ${delta >= 0 ? "text-good" : "text-bad"}`}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toLocaleString("de-DE", { maximumFractionDigits: 2 })}
          </span>
        )}
      </div>
      {points.length < 2 ? (
        <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-line px-4 text-center text-xs text-dim">
          Noch kein Verlauf. xtracker speichert täglich einen Snapshot, ab dem zweiten Tag erscheint hier die Kurve.
        </div>
      ) : (
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={points} margin={{ top: 6, right: 8, bottom: 0, left: 0 }}>
              <CartesianGrid stroke="rgb(var(--line))" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="day" stroke="rgb(var(--dim))" fontSize={10} tickLine={false} axisLine={false} minTickGap={22} />
              <YAxis stroke="rgb(var(--dim))" fontSize={10} tickLine={false} axisLine={false} domain={["auto", "auto"]} width={52} />
              <Tooltip
                contentStyle={{ background: "rgb(var(--panel))", border: "1px solid rgb(var(--line))", borderRadius: 12, fontSize: 12 }}
                labelStyle={{ color: "rgb(var(--dim))" }}
                formatter={(v: number) => [v.toLocaleString("de-DE", { maximumFractionDigits: 2 }), title]}
              />
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} isAnimationActive animationDuration={1400} animationEasing="ease-out" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
