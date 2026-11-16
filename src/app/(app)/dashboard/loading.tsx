import { Sk, SkCard } from "@/components/ui/Skeleton";
import { WelcomeBanner } from "@/components/learner/WelcomeBanner";

export default function DashboardLoading() {
  return (
    <div className="flex flex-col gap-4 xl:flex-row" aria-busy="true" aria-label="Memuat">
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <WelcomeBanner />
        <div className="grid gap-3.5 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Sk key={i} className="h-[98px] rounded-xl" />
          ))}
        </div>
        <div className="flex flex-col gap-4 lg:flex-row">
          <SkCard className="flex min-w-0 flex-1 flex-col gap-5">
            <div className="flex justify-between">
              <Sk className="h-3 w-full max-w-[480px]" />
              <Sk className="h-3 w-4 rounded-full" />
            </div>
            <div className="flex items-center gap-6">
              <div className="grid size-[118px] shrink-0 place-items-center rounded-full border-[10px] border-[#e3e8f2]">
                <Sk className="h-3 w-12" />
              </div>
              <div className="flex flex-1 flex-col gap-2">
                <Sk className="h-2.5 w-24" />
                <Sk className="h-2.5 w-full" />
                <Sk className="h-2.5 w-full" />
              </div>
              <div className="hidden w-[140px] flex-col gap-3 sm:flex">
                {Array.from({ length: 3 }, (_, i) => (
                  <Sk key={i} className="h-2.5" />
                ))}
              </div>
            </div>
          </SkCard>
          <SkCard className="flex flex-col gap-4 lg:w-[300px] lg:shrink-0">
            <Sk className="h-3 w-3/4" />
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="flex items-center gap-3">
                <Sk className="size-6 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Sk className="h-2.5 w-3/4" />
                  <Sk className="h-2 w-1/2" />
                </div>
              </div>
            ))}
          </SkCard>
        </div>
        <SkCard className="flex flex-col gap-4">
          <Sk className="h-3 w-full" />
          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="overflow-hidden rounded-[10px] border border-line">
                <Sk className="h-[84px] rounded-none" />
                <div className="flex flex-col gap-2 p-3">
                  <Sk className="h-2.5 w-3/4" />
                  <Sk className="h-2 w-1/2" />
                  <Sk className="h-2 w-full" />
                  <Sk className="h-8 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </SkCard>
      </div>
      <aside className="flex flex-col gap-4 xl:w-[300px] xl:shrink-0">
        <SkCard className="flex flex-col gap-4">
          <Sk className="h-3 w-full" />
          <Sk className="h-[260px] rounded-lg" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Sk className="size-9 rounded-lg" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Sk className="h-2.5 w-3/4" />
                <Sk className="h-2 w-1/2" />
              </div>
              <Sk className="h-8 w-16 rounded-md" />
            </div>
          ))}
        </SkCard>
        <SkCard className="flex flex-1 flex-col gap-4">
          <Sk className="h-3 w-3/4" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Sk className="size-12 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Sk className="h-2.5 w-3/4" />
                <Sk className="h-2 w-full" />
                <Sk className="h-2 w-1/2" />
              </div>
            </div>
          ))}
        </SkCard>
      </aside>
    </div>
  );
}
