function Card({ className = "" }: { className?: string }) {
  return <div className={`rounded-xl border border-border bg-secondary/40 ${className}`} />;
}

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-6 py-8">
      <div className="mb-6 space-y-2">
        <div className="h-3 w-32 rounded bg-secondary" />
        <div className="h-8 w-64 rounded bg-secondary" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card className="h-80" />
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <Card className="h-48" />
            <Card className="h-48" />
          </div>
        </div>
        <div className="flex flex-col gap-6">
          <Card className="h-32" />
          <Card className="h-48" />
          <Card className="h-48" />
        </div>
      </div>
    </div>
  );
}
