import { fmtCell } from "@/lib/format";
import type { StatTable } from "@/lib/types";
import Reveal from "./Reveal";

export default function StatTableView({ table, collapsed = false }: { table: StatTable; collapsed?: boolean }) {
  const body = (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[34rem] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-dim">
            <th className="px-4 py-3 font-medium">&nbsp;</th>
            {table.columns.map((c) => <th key={c} className="px-3 py-3 text-right font-medium">{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, i) => (
            <tr key={r.label} className="group border-b border-line/50 transition-colors last:border-0 hover:bg-brand/5" style={{ animation: `fade-in .5s ${i * 40}ms both` }}>
              <th className="px-4 py-2.5 text-left font-medium">{r.label}</th>
              {r.cells.map((c, j) => <td key={j} className="px-3 py-2.5 text-right tabular-nums text-dim transition-colors group-hover:text-ink">{fmtCell(c)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  return (
    <Reveal>
      <section className="card overflow-hidden">
        {collapsed ? (
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between p-4">
              <span>
                <span className="font-semibold">{table.title}</span>
                {table.subtitle && <span className="ml-2 text-xs text-dim">{table.subtitle}</span>}
              </span>
              <span className="text-dim transition-transform duration-300 group-open:rotate-180">▾</span>
            </summary>
            {body}
          </details>
        ) : (
          <>
            <div className="p-4 pb-2">
              <h2 className="font-semibold">{table.title}</h2>
              {table.subtitle && <p className="text-xs text-dim">{table.subtitle}</p>}
            </div>
            {body}
          </>
        )}
      </section>
    </Reveal>
  );
}
