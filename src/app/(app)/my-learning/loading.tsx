import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

function CardSk() {
  return (
    <div className="overflow-hidden rounded-[10px] border border-line">
      <Sk className="h-[84px] rounded-none" />
      <div className="flex flex-col gap-2 p-3">
        <Sk className="h-2.5 w-3/4" />
        <Sk className="h-2 w-1/2" />
        <Sk className="h-2 w-full" />
        <Sk className="ml-auto h-8 w-1/3 rounded-md" />
      </div>
    </div>
  );
}

export default function MyLearningLoading() {
  return (
    <PageLayout
      header={
        <PageHeader
          title="My Learning"
          description="Manage your courses, track your progress, and continue your learning journey."
          actions={
            <div className="flex gap-3">
              <Sk className="h-[76px] w-[220px] rounded-xl" />
              <Sk className="h-[76px] w-[180px] rounded-xl" />
            </div>
          }
        />
      }
      aside={
        <>
          <SkCard>
            <SkList rows={3} />
          </SkCard>
          <SkCard className="grid grid-cols-2 gap-2.5">
            {Array.from({ length: 4 }, (_, i) => (
              <Sk key={i} className="h-[66px] rounded-lg" />
            ))}
          </SkCard>
          <SkCard>
            <SkList rows={3} />
          </SkCard>
          <SkCard>
            <SkList rows={2} />
          </SkCard>
        </>
      }
    >
      <SkCard className="flex flex-col gap-5">
        <div className="flex gap-6 border-b border-line pb-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Sk key={i} className="h-6 w-20 rounded-md" />
          ))}
        </div>
        <div className="flex gap-3">
          <Sk className="h-10 flex-1 rounded-lg" />
          <Sk className="hidden h-10 w-[150px] rounded-lg sm:block" />
          <Sk className="hidden h-10 w-[150px] rounded-lg sm:block" />
        </div>
        {Array.from({ length: 2 }, (_, s) => (
          <div key={s} className="flex flex-col gap-3">
            <Sk className="h-3 w-32" />
            <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <CardSk key={i} />
              ))}
            </div>
          </div>
        ))}
      </SkCard>
    </PageLayout>
  );
}
