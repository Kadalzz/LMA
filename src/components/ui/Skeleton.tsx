import { cn } from "@/lib/utils";

export function Sk({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded", className)} />;
}

export function SkCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn("rounded-xl border border-line bg-white p-5", className)}>{children}</div>;
}

export function SkList({ rows = 4, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Sk className="size-9 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Sk className="h-2.5 w-3/4" />
            <Sk className="h-2 w-1/2" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkTable({ rows = 8, cols = 6 }: { rows?: number; cols?: number }) {
  return (
    <div className="flex flex-col">
      <Sk className="mb-1 h-8 rounded-md" />
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-4 border-b border-line py-3">
          <Sk className="size-3 rounded-sm" />
          <Sk className="h-7 w-10 rounded-md" />
          <div className="flex flex-[3] flex-col gap-1.5">
            <Sk className="h-2.5 w-4/5" />
            <Sk className="h-2 w-3/5" />
          </div>
          {Array.from({ length: cols - 2 }, (_, c) => (
            <Sk key={c} className="h-3 flex-1" />
          ))}
        </div>
      ))}
    </div>
  );
}

export function PageSkeleton({ aside = true }: { aside?: boolean }) {
  return (
    <div className="flex flex-col gap-4 xl:flex-row" aria-busy="true" aria-label="Memuat">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <Sk className="h-[112px] rounded-[14px]" />
        <SkCard className="flex flex-col gap-4 md:flex-row">
          <Sk className="h-48 w-full rounded-xl md:w-80" />
          <div className="flex flex-1 flex-col gap-3">
            <Sk className="h-3 w-40" />
            <Sk className="h-5 w-3/4" />
            <Sk className="h-2.5 w-full" />
            <Sk className="h-2.5 w-2/3" />
            <Sk className="mt-auto h-10 w-36 rounded-md" />
          </div>
        </SkCard>
        <SkCard className="flex flex-col gap-3">
          <Sk className="h-4 w-48" />
          {Array.from({ length: 5 }, (_, i) => (
            <Sk key={i} className="h-14 rounded-xl" />
          ))}
        </SkCard>
      </div>
      {aside && (
        <aside className="flex flex-col gap-4 xl:w-[300px] xl:shrink-0">
          <SkCard>
            <SkList rows={4} />
          </SkCard>
          <SkCard>
            <SkList rows={3} />
          </SkCard>
        </aside>
      )}
    </div>
  );
}
