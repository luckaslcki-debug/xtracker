export default function Logo({ size = 32, animated = true }: { size?: number; animated?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="xtracker" className={animated ? "transition-transform duration-500 group-hover:rotate-90" : undefined}>
      <defs>
        <linearGradient id="xt-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ff7a30" />
          <stop offset="1" stopColor="#ff2d75" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0b0d12" />
      <path d="M17 17l30 30M47 17L17 47" stroke="url(#xt-g)" strokeWidth="9" strokeLinecap="round" />
      <circle cx="32" cy="32" r="4.5" fill="#fff" />
    </svg>
  );
}
