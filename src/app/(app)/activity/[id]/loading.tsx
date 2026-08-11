export default function ActivityLoading() {
  return (
    <div className="mx-auto max-w-3xl animate-pulse px-6 py-8">
      <div className="mb-6 h-4 w-32 rounded bg-secondary" />
      <div className="flex flex-col gap-6">
        <div className="h-28 rounded-xl border border-border bg-secondary/40" />
        <div className="h-12 rounded-xl border border-border bg-secondary/40" />
        <div className="h-24 rounded-xl border border-border bg-secondary/40" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="h-56 rounded-xl border border-border bg-secondary/40" />
          <div className="h-56 rounded-xl border border-border bg-secondary/40" />
        </div>
        <div className="h-40 rounded-xl border border-border bg-secondary/40" />
      </div>
    </div>
  );
}
