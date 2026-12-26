import type { Cell } from "./types";

const DASH = "–";

export function fmtInt(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  return Math.round(v).toLocaleString("de-DE");
}

export function fmtKd(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  return v.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function fmtPct(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return DASH;
  return `${v.toLocaleString("de-DE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
}

export function fmtHours(minutes: number | null | undefined): string {
  if (minutes === null || minutes === undefined || !Number.isFinite(minutes)) return DASH;
  return `${fmtInt(minutes / 60)} h`;
}

export function fmtCell(c: Cell): string {
  if (c === null) return DASH;
  if (typeof c === "string") return c;
  return Number.isInteger(c) ? fmtInt(c) : fmtKd(c);
}
