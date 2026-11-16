import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard } from "@/components/ui/Skeleton";

export default function CoursesLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Courses" description="Explore our learning resources to develop your skills and knowledge." />}
      aside={
        <SkCard className="flex flex-col gap-3">
          <Sk className="h-3 w-full" />
          <Sk className="h-2.5 w-12" />
          <Sk className="h-9 rounded-lg" />
          <Sk className="h-2.5 w-16" />
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <Sk className="size-3.5 rounded-sm" />
              <Sk className="h-2.5 flex-1" />
            </div>
          ))}
          <Sk className="h-2.5 w-12" />
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="flex items-center gap-2.5">
              <Sk className="size-3.5 rounded-sm" />
              <Sk className="h-2.5 flex-1" />
            </div>
          ))}
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="h-9 rounded-lg" />
          ))}
        </SkCard>
      }
    >
      <SkCard className="flex gap-2 p-2.5">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-2 py-2.5">
            <Sk className="size-8 rounded-lg" />
            <Sk className="h-2 w-4/5" />
          </div>
        ))}
      </SkCard>
      <SkCard className="flex flex-col gap-4">
        <div className="flex gap-3">
          <Sk className="h-10 flex-1 rounded-lg" />
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="hidden h-10 w-[150px] rounded-lg sm:block" />
          ))}
        </div>
        <Sk className="h-2.5 w-28" />
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Sk key={i} className="h-[340px] rounded-xl" />
          ))}
        </div>
      </SkCard>
    </PageLayout>
  );
}
