export default function Loading() {
  return (
    <div className="px-4 pt-6">
      <div className="mb-4 h-7 w-40 animate-pulse rounded-xl bg-muted" />
      <div className="mb-6 h-24 animate-pulse rounded-[1.75rem] bg-muted" />
      <div className="flex flex-col gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-16 animate-pulse rounded-[1.75rem] bg-muted" />
        ))}
      </div>
    </div>
  );
}
