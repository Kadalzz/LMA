import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList, SkTable } from "@/components/ui/Skeleton";

export default function AdminCoursesLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Course Management" description="Create, manage, and organize courses, content, and learning activities." />}
      aside={
        <>
          <SkCard>
            <SkList rows={4} />
          </SkCard>
          <SkCard>
            <SkList rows={5} />
          </SkCard>
        </>
      }
    >
      <SkCard className="flex flex-col gap-4">
        <div className="flex gap-3">
          <Sk className="h-10 flex-1 rounded-lg" />
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="hidden h-10 w-[130px] rounded-lg sm:block" />
          ))}
        </div>
        <SkTable rows={8} />
      </SkCard>
    </PageLayout>
  );
}
