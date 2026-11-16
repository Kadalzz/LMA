import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Sk, SkCard, SkList, SkTable } from "@/components/ui/Skeleton";

export default function AdminUsersLoading() {
  return (
    <PageLayout
      header={<PageHeader title="User Management" description="Kelola akun, role, dan akses pengguna LMS." />}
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
