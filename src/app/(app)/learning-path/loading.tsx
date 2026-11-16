import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

export default function LearningPathLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Learning Path" description="Structured learning journey to build your skills step by step." plain />}
      aside={
        <>
          <SkCard className="flex flex-col gap-4">
            <Sk className="h-3 w-full" />
            <div className="flex items-center gap-4">
              <div className="grid size-24 place-items-center rounded-full border-[10px] border-[#e3e8f2]">
                <Sk className="h-3 w-10" />
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <Sk className="h-2.5 w-full" />
                <Sk className="h-2 w-2/3" />
              </div>
            </div>
            <Sk className="h-16 rounded-lg" />
          </SkCard>
          <SkCard>
            <SkList rows={5} />
          </SkCard>
          <SkCard>
            <SkList rows={3} />
          </SkCard>
        </>
      }
    >
      <SkCard className="flex flex-col gap-4 md:flex-row">
        <Sk className="h-[180px] w-full rounded-lg md:w-72" />
        <div className="flex flex-1 flex-col gap-2.5">
          <Sk className="h-4 w-24" />
          <Sk className="h-3 w-full" />
          <Sk className="h-3 w-2/3" />
          <Sk className="h-2.5 w-1/2" />
        </div>
        <div className="flex w-full flex-col gap-2 md:w-56">
          <Sk className="h-9 rounded-md" />
          <Sk className="h-2.5" />
          <Sk className="h-2.5 w-3/4" />
        </div>
      </SkCard>
      <SkCard className="flex flex-col gap-3">
        <div className="flex gap-3 border-b border-line pb-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Sk key={i} className="h-7 w-20 rounded-md" />
          ))}
        </div>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Sk className="size-6 rounded-full" />
            <div className="flex flex-1 items-center gap-4 rounded-lg border border-line p-2">
              <Sk className="h-[52px] w-[100px] rounded-md" />
              <div className="flex flex-1 flex-col gap-2">
                <Sk className="h-3 w-16" />
                <Sk className="h-2.5 w-4/5" />
                <Sk className="h-2 w-3/5" />
              </div>
              <Sk className="hidden h-8 w-20 rounded-md sm:block" />
            </div>
          </div>
        ))}
      </SkCard>
    </PageLayout>
  );
}
