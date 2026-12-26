"use client";

import { useEffect, useRef, useState } from "react";

/** Counts from 0 to `value` once the element scrolls into view. `text` is the server-formatted final string. */
export default function CountUp({ value, text, decimals = 0, suffix = "", durationMs = 1100 }: {
  value: number | null;
  text: string;
  decimals?: number;
  suffix?: string;
  durationMs?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    const el = ref.current;
    if (!el || value === null || !Number.isFinite(value)) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") return;
    let raf = 0;
    const fmt = (v: number) => v.toLocaleString("de-DE", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix;
    setDisplay(fmt(0));
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const t0 = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - t0) / durationMs);
        const eased = 1 - Math.pow(1 - p, 3);
        setDisplay(fmt(value * eased));
        if (p < 1) raf = requestAnimationFrame(step);
        else setDisplay(text);
      };
      raf = requestAnimationFrame(step);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, text, decimals, suffix, durationMs]);

  return <span ref={ref} className="tabular-nums">{display}</span>;
}
