export default function Loading() {
  return (
    <div className="flex flex-col gap-4 xl:flex-row" aria-busy="true" aria-label="Loading">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="skeleton h-[120px] rounded-[14px]" />
        <div className="grid gap-3.5 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex items-center gap-3.5 rounded-xl border border-line bg-white p-4">
              <div className="skeleton size-14 rounded-xl" />
              <div className="flex flex-1 flex-col gap-2">
                <div className="skeleton h-5 w-16 rounded" />
                <div className="skeleton h-3.5 w-28 rounded" />
              </div>
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-line bg-white p-5">
          <div className="skeleton mb-5 h-5 w-48 rounded" />
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="overflow-hidden rounded-[10px] border border-line">
                <div className="skeleton h-[84px]" />
                <div className="flex flex-col gap-2 p-3">
                  <div className="skeleton h-4 w-3/4 rounded" />
                  <div className="skeleton h-3 w-1/2 rounded" />
                  <div className="skeleton h-2 rounded" />
                  <div className="skeleton h-9 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <aside className="flex flex-col gap-4 xl:w-[300px] xl:shrink-0">
        <div className="skeleton h-80 rounded-xl" />
        <div className="skeleton h-64 rounded-xl" />
      </aside>
    </div>
  );
}
