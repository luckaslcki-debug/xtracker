export default function Loading() {
  return (
    <div className="flex h-[50vh] items-center justify-center" role="status" aria-label="Lädt">
      <div className="relative h-14 w-14">
        <div className="absolute inset-0 animate-spin rounded-full border-2 border-line border-t-brand" />
        <div className="absolute inset-3 animate-spin rounded-full border-2 border-line border-b-brand2 [animation-direction:reverse]" />
      </div>
    </div>
  );
}
