export default function CalendarLoading() {
  return (
    <div className="animate-pulse p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="h-8 w-40 rounded bg-secondary" />
        <div className="h-9 w-64 rounded bg-secondary" />
      </div>
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-xl border border-border bg-border">
        {Array.from({ length: 42 }).map((_, i) => (
          <div key={i} className="h-24 bg-card" />
        ))}
      </div>
    </div>
  );
}
