import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList } from "@/components/ui/Skeleton";

export default function DiscussionLoading() {
  return (
    <PageLayout
      header={<PageHeader title="Discussion" description="Ask questions, share knowledge, and learn together with your peers and instructors." />}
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
          {Array.from({ length: 5 }, (_, i) => (
            <Sk key={i} className="h-7 w-24 rounded-md" />
          ))}
        </div>
        <div className="flex gap-3">
          <Sk className="h-10 flex-1 rounded-lg" />
          {Array.from({ length: 3 }, (_, i) => (
            <Sk key={i} className="hidden h-10 w-[130px] rounded-lg sm:block" />
          ))}
        </div>
        {Array.from({ length: 7 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 border-b border-line py-3">
            <Sk className="size-8 rounded-md" />
            <div className="flex flex-1 flex-col gap-2">
              <Sk className="h-3 w-3/5" />
              <Sk className="h-2.5 w-4/5" />
              <Sk className="h-4 w-40 rounded-md" />
            </div>
            <Sk className="hidden h-5 w-16 rounded-md sm:block" />
            <Sk className="size-8 rounded-full" />
          </div>
        ))}
      </SkCard>
    </PageLayout>
  );
}
