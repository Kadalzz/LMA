import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

export default function LiveSessionLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Live Session" description="Join live classes, webinars, and interactive training sessions with our experts." />}
      aside={
        <>
          <SkCard className="flex flex-col gap-3">
            <Sk className="h-3 w-full" />
            <Sk className="h-[260px] rounded-lg" />
            <Sk className="h-2 w-2/3" />
          </SkCard>
          <SkCard className="flex flex-col gap-3">
            <Sk className="h-3 w-full" />
            <Sk className="h-9 rounded-lg" />
            <div className="grid grid-cols-2 gap-2">
              <Sk className="h-9 rounded-lg" />
              <Sk className="h-9 rounded-lg" />
            </div>
            <Sk className="h-9 rounded-lg" />
            <Sk className="h-9 rounded-lg" />
          </SkCard>
          <SkCard>
            <SkList rows={2} />
          </SkCard>
        </>
      }
    >
      <SkCard className="flex flex-col gap-4">
        <div className="flex gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="h-7 w-28 rounded-md" />
          ))}
        </div>
        {Array.from({ length: 4 }, (_, i) => (
          <Sk key={i} className="h-40 rounded-xl" />
        ))}
        <div className="grid gap-3 md:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="h-16 rounded-lg" />
          ))}
        </div>
      </SkCard>
    </PageLayout>
  );
}
