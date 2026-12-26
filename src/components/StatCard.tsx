import CountUp from "./CountUp";
import Reveal from "./Reveal";
import Tilt from "./Tilt";

export default function StatCard({ label, text, value, decimals = 0, suffix = "", delay = 0, hint }: {
  label: string;
  text: string;
  value: number | null;
  decimals?: number;
  suffix?: string;
  delay?: number;
  hint?: string;
}) {
  return (
    <Reveal delay={delay}>
      <Tilt className="card h-full p-4">
        <p className="text-xs font-medium uppercase tracking-wider text-dim">{label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight">
          {value === null ? text : <CountUp value={value} text={text} decimals={decimals} suffix={suffix} />}
        </p>
        {hint && <p className="mt-1 text-xs text-dim">{hint}</p>}
      </Tilt>
    </Reveal>
  );
}
