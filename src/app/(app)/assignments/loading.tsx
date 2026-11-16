import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList, SkTable } from "@/components/ui/Skeleton";

export default function AssignmentsLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Assignments" description="View and manage your assignments. Submit your work and track your progress." />}
      aside={
        <>
          <SkCard className="flex flex-col gap-3">
            <Sk className="h-3 w-full" />
            <div className="grid grid-cols-2 gap-2.5">
              {Array.from({ length: 6 }, (_, i) => (
                <Sk key={i} className="h-[74px] rounded-lg" />
              ))}
            </div>
          </SkCard>
          <SkCard className="flex flex-col gap-3">
            <Sk className="h-3 w-full" />
            <Sk className="h-[230px] rounded-lg" />
          </SkCard>
          <SkCard>
            <SkList rows={4} />
          </SkCard>
        </>
      }
    >
      <SkCard className="flex flex-col gap-4">
        <div className="flex gap-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Sk key={i} className="h-7 w-24 rounded-md" />
          ))}
        </div>
        <div className="flex gap-3">
          <Sk className="h-10 flex-1 rounded-lg" />
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="hidden h-10 w-[140px] rounded-lg sm:block" />
          ))}
        </div>
        <SkTable rows={10} />
      </SkCard>
    </PageLayout>
  );
}
