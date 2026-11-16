import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

export default function QuizzesLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Quizzes" description="Test your understanding and track your progress with quizzes and assessments." />}
      aside={
        <>
          <SkCard className="flex flex-col gap-4">
            <Sk className="h-3 w-full" />
            <div className="flex items-center gap-4">
              <div className="size-24 rounded-full border-[10px] border-[#e3e8f2]" />
              <div className="flex flex-1 flex-col gap-2">
                <Sk className="h-2.5 w-2/3" />
                <Sk className="h-4 w-1/2" />
              </div>
            </div>
            <Sk className="h-16 rounded-lg" />
          </SkCard>
          <SkCard>
            <SkList rows={4} />
          </SkCard>
          <SkCard>
            <SkList rows={4} />
          </SkCard>
        </>
      }
    >
      <SkCard className="flex flex-col gap-4">
        <div className="flex gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Sk key={i} className="h-7 w-28 rounded-md" />
          ))}
        </div>
        <div className="flex gap-3">
          <Sk className="h-10 flex-1 rounded-lg" />
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="hidden h-10 w-[130px] rounded-lg sm:block" />
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Sk key={i} className="h-[340px] rounded-xl" />
          ))}
        </div>
      </SkCard>
    </PageLayout>
  );
}
