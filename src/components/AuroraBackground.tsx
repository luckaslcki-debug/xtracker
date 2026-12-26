export default function AuroraBackground() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="bg-grid absolute inset-x-0 top-0 h-[70vh]" />
      <div className="blob animate-drift -left-24 top-10 h-[420px] w-[420px] bg-brand" />
      <div className="blob animate-drift right-[-8%] top-32 h-[480px] w-[480px] bg-brand2" style={{ animationDelay: "-6s" }} />
      <div className="blob animate-drift left-1/3 top-[55vh] h-[380px] w-[380px] bg-[#7c5cff]" style={{ animationDelay: "-11s" }} />
    </div>
  );
}
