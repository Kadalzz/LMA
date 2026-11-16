import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

export default function CalendarLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Calendar" description="View your learning schedule including live sessions, deadlines, and important events." />}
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
        <div className="flex justify-between">
          <Sk className="h-5 w-40" />
          <Sk className="h-9 w-48 rounded-lg" />
        </div>
        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: 35 }, (_, i) => (
            <Sk key={i} className="h-24 rounded-md" />
          ))}
        </div>
      </SkCard>
    </PageLayout>
  );
}
