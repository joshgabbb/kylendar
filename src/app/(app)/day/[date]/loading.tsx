export default function DayLoading() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse px-6 py-8">
      <div className="mb-6 h-4 w-32 rounded bg-secondary" />
      <div className="mb-8 flex items-center gap-4">
        <div className="h-12 w-12 rounded-full bg-secondary" />
        <div className="space-y-2">
          <div className="h-7 w-56 rounded bg-secondary" />
          <div className="h-3 w-72 rounded bg-secondary" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="h-3 w-20 rounded bg-secondary" />
            <div className="h-24 rounded-xl border border-border bg-secondary/40" />
          </div>
        ))}
      </div>
    </div>
  );
}
