export function DealerInventorySkeleton() {
  return (
    <section
      aria-label="Loading inventory"
      aria-busy="true"
      data-testid="inventory-loading-skeleton"
      className="space-y-5 animate-pulse"
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="h-8 w-36 rounded-lg bg-slate-200" />
        <div className="flex gap-2.5">
          <div className="h-11 w-28 rounded-xl bg-slate-200 hidden sm:block" />
          <div className="h-11 w-full sm:w-32 rounded-xl bg-slate-200" />
        </div>
      </div>

      {/* Toolbar skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 space-y-2.5">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="h-11 flex-1 rounded-xl bg-slate-100" />
          <div className="flex gap-2">
            <div className="h-11 w-40 rounded-xl bg-slate-100" />
            <div className="h-11 w-24 rounded-xl bg-slate-100" />
          </div>
        </div>
        <div className="h-11 w-full rounded-xl bg-slate-100" />
      </div>

      {/* Rows skeleton */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden divide-y divide-slate-200">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="p-4 sm:px-5 sm:py-4">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 flex-1">
                <div className="h-16 w-24 rounded-xl bg-slate-200 shrink-0" />
                <div className="space-y-2 flex-1 max-w-sm">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-5 w-28 rounded bg-slate-100" />
                  <div className="h-3 w-56 rounded bg-slate-100" />
                </div>
              </div>
              <div className="hidden lg:flex items-center gap-2">
                <div className="h-11 w-20 rounded-xl bg-slate-200" />
                <div className="h-11 w-16 rounded-xl bg-slate-100" />
                <div className="h-11 w-11 rounded-xl bg-slate-100" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
