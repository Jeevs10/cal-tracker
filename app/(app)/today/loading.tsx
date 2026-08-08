export default function Loading() {
  return (
    <div className="px-4 pt-6">
      <div className="mb-3 flex items-center justify-between">
        <div className="h-6 w-24 animate-pulse rounded-xl bg-muted" />
        <div className="h-5 w-16 animate-pulse rounded-xl bg-muted" />
      </div>
      <div className="mb-4 min-h-[62dvh] animate-pulse rounded-[2rem] bg-muted" />
      <div className="mb-6 h-32 animate-pulse rounded-[1.75rem] bg-muted" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-[1.75rem] bg-muted" />
        ))}
      </div>
    </div>
  );
}
