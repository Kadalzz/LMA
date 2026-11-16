import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

export default function CertificatesLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Certificates" description="Showcase your achievements and keep track of your learning journey." />}
      aside={
        <>
          <SkCard className="flex flex-col gap-4">
            <Sk className="h-3 w-full" />
            <div className="flex items-center gap-4">
              <div className="size-24 rounded-full border-[10px] border-[#e3e8f2]" />
              <div className="flex flex-1 flex-col gap-2">
                <Sk className="h-3 w-1/2" />
                <Sk className="h-2.5 w-3/4" />
              </div>
            </div>
            <Sk className="h-16 rounded-lg" />
          </SkCard>
          <SkCard>
            <SkList rows={6} />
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
        <Sk className="h-10 rounded-lg" />
        <Sk className="h-[180px] rounded-xl" />
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Sk key={i} className="h-[260px] rounded-xl" />
          ))}
        </div>
      </SkCard>
    </PageLayout>
  );
}
