export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl space-y-8" aria-busy="true" aria-label="Loading gallery">
      <div className="h-24 animate-pulse rounded-2xl bg-[#C9A8B8]/25" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="aspect-[4/5] animate-pulse rounded-2xl bg-[#C9A8B8]/25" />
        ))}
      </div>
    </div>
  );
}
