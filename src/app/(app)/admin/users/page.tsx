import type { Metadata } from "next";
import Link from "next/link";
import { Download, Upload } from "lucide-react";
import { ActiveSwitch } from "@/components/admin/ActiveSwitch";
import { UserModal } from "@/components/admin/UserForm";
import { ServiceKeyNotice } from "@/components/layout/AdminNotice";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyPanel, EmptyState, Highlight, NoResults, SearchSummary, clearParam } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { ConfirmSubmit } from "@/components/ui/Form";
import { LibIcon, type LibIconName } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isAdminApiConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { cn, formatDate, relativeTime } from "@/lib/utils";
import { deleteUser, saveUser, setUserActive } from "./actions";

export const metadata: Metadata = { title: "User Management" };

const ROLE_BADGE: Record<Role, "blue" | "orange" | "purple"> = { learner: "blue", instructor: "orange", admin: "purple" };
const ROLE_BAR: Record<Role, "primary" | "accent" | "purple"> = { learner: "primary", instructor: "accent", admin: "purple" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; department?: string; page?: string; new?: string; edit?: string }>;
}) {
  const sp = await searchParams;
  const { user } = await requireRole(["admin"]);
  const supabase = await createClient();
  const [{ data }, settings] = await Promise.all([
    supabase.from("profiles").select("id, full_name, email, avatar_url, role, department, is_active, created_at").order("created_at", { ascending: false }),
    getSettings(),
  ]);
  const all = data ?? [];
  const q = sp.q?.toLowerCase();
  const list = all.filter(
    (u) =>
      (!q || `${u.full_name} ${u.email}`.toLowerCase().includes(q)) &&
      (!sp.role || u.role === sp.role) &&
      (!sp.department || u.department === sp.department) &&
      (!sp.status || (sp.status === "active" ? u.is_active : !u.is_active)),
  );
  const departments = [...new Set(all.map((u) => u.department).filter(Boolean))] as string[];
  const page = pageParam(sp.page);
  const pageSize = settings.preferences.items_per_page;
  const count = (r: Role) => all.filter((u) => u.role === r).length;

  const base = { ...sp, new: undefined, edit: undefined };
  const clearHref = clearParam("/admin/users", base);
  const closeHref = clearParam("/admin/users", base, "new");
  const withParam = (k: string, v: string) => `/admin/users?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), [k]: v })}`;
  const editing = sp.edit ? all.find((u) => u.id === sp.edit) : undefined;
  const modal =
    sp.new || editing ? (
      <UserModal
        action={saveUser}
        departments={departments}
        defaultRole={settings.defaults.user_role}
        initial={editing ? { ...editing, role: editing.role as string } : undefined}
        self={editing?.id === user.id}
        closeHref={closeHref}
      />
    ) : null;
  const header = <PageHeader title="User Management" description="Kelola akun, role, dan akses pengguna LMS." />;

  if (all.length === 0) {
    return (
      <div className="flex min-h-[calc(100vh-112px)] flex-col gap-4">
        {header}
        <EmptyPanel
          icon="users"
          title="Belum ada pengguna"
          description="Tambahkan pengguna pertama atau impor dari file CSV."
          action={
            <>
              <LinkButton href={withParam("new", "1")} variant="outline" scroll={false}>
                + Tambah User
              </LinkButton>
              <LinkButton href="/admin/users/import" variant="ghost">
                Import CSV
              </LinkButton>
            </>
          }
        />
        {modal}
      </div>
    );
  }

  return (
    <PageLayout
      header={header}
      aside={
        <>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Distribusi Role" size="md" />
            {(["learner", "instructor", "admin"] as Role[]).map((r) => (
              <div key={r} className="flex flex-col gap-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-ink">{ROLE_LABEL[r]}</span>
                  <span className="font-semibold text-ink">{count(r)}</span>
                </div>
                <ProgressBar value={(count(r) / all.length) * 100} tone={ROLE_BAR[r]} />
              </div>
            ))}
          </Card>
          <Card className="flex flex-col gap-2.5">
            <CardHeader title="Departemen" size="md" />
            {departments.length === 0 && <p className="text-[13px] text-muted">Belum ada departemen.</p>}
            {departments.map((d) => (
              <Link key={d} href={`/admin/users?department=${encodeURIComponent(d)}`} className="flex items-center gap-2.5 text-[13px]">
                <span className="grid size-6 place-items-center rounded-md bg-primary-light text-primary">
                  <LibIcon name="users" size={12} />
                </span>
                <span className="flex-1 text-ink">{d}</span>
                <span className="text-muted">{all.filter((u) => u.department === d).length}</span>
              </Link>
            ))}
          </Card>
          <Card className="flex flex-col gap-3">
            <CardHeader title="Aktivitas Terbaru" size="md" />
            {all.slice(0, 4).map((u) => (
              <div key={u.id} className="flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-success-light text-success">
                  <LibIcon name="plus" size={14} />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-navy-dark">User baru ditambahkan</p>
                  <p className="truncate text-xs text-ink">
                    {u.full_name} · {ROLE_LABEL[u.role as Role]}
                  </p>
                  <p className="text-[11px] text-muted">{relativeTime(u.created_at)}</p>
                </div>
              </div>
            ))}
          </Card>
        </>
      }
    >
      {!isAdminApiConfigured && <ServiceKeyNotice />}
      <div className="grid gap-3 sm:grid-cols-3 2xl:grid-cols-6">
        <Stat icon="users" tone="bg-primary" value={all.length} label="Total Users" />
        <Stat icon="graduation" tone="bg-success" value={count("learner")} label="Learner" />
        <Stat icon="edit" tone="bg-accent" value={count("instructor")} label="Instructor" />
        <Stat icon="shield" tone="bg-purple" value={count("admin")} label="Administrator" />
        <Stat icon="lock" tone="bg-danger" value={all.filter((u) => !u.is_active).length} label="Nonaktif" />
        <LinkButton href={withParam("new", "1")} scroll={false} className="h-auto min-h-[66px]">
          <LibIcon name="plus" size={16} /> Tambah User
        </LinkButton>
      </div>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <FilterBar
              placeholder="Search name or email..."
              selects={[
                { name: "role", label: "All Roles", options: (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] })) },
                { name: "department", label: "All Departments", options: departments.map((d) => ({ value: d, label: d })) },
                { name: "status", label: "All Status", options: [{ value: "active", label: "Aktif" }, { value: "inactive", label: "Nonaktif" }] },
              ]}
            />
          </div>
          <LinkButton href="/admin/users/import" variant="outline">
            <Upload className="size-4" /> Import CSV
          </LinkButton>
          <a href="/admin/users/export" className={buttonClass({ variant: "outline" })}>
            <Download className="size-4" /> Export CSV
          </a>
        </div>
        {sp.q && list.length > 0 && <SearchSummary count={list.length} query={sp.q} clearHref={clearHref} />}
        {list.length === 0 ? (
          sp.q ? (
            <NoResults query={sp.q} clearHref={clearHref} description="Periksa ejaan nama atau email, atau coba filter lain." />
          ) : (
            <EmptyState icon="users" title="Tidak ada pengguna di filter ini" description="Coba ubah filter yang dipilih." className="py-12" />
          )
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Pengguna</Th>
                <Th>Role</Th>
                <Th>Departemen</Th>
                <Th>Status</Th>
                <Th>Bergabung</Th>
                <Th className="text-right">Aksi</Th>
              </tr>
            </thead>
            <tbody>
              {paginate(list, page, pageSize).map((u) => (
                <tr key={u.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={u.full_name} src={u.avatar_url} className="size-9 text-xs" />
                      <div>
                        <Link href={`/admin/users/${u.id}`} className="font-semibold text-navy-dark hover:text-primary">
                          <Highlight text={u.full_name} query={sp.q} />
                        </Link>
                        <p className="text-xs text-muted">
                          <Highlight text={u.email} query={sp.q} />
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={ROLE_BADGE[u.role as Role]}>{ROLE_LABEL[u.role as Role]}</Badge>
                  </Td>
                  <Td>{u.department ?? "-"}</Td>
                  <Td>
                    <ActiveSwitch action={setUserActive} id={u.id} name={u.full_name} active={u.is_active} disabled={u.id === user.id} />
                  </Td>
                  <Td className="text-muted">{formatDate(u.created_at)}</Td>
                  <Td>
                    <div className="flex items-center justify-end gap-1">
                      <Link href={withParam("edit", u.id)} scroll={false} aria-label={`Ubah ${u.full_name}`} className="grid size-8 place-items-center rounded-md text-ink hover:bg-canvas">
                        <LibIcon name="edit" size={16} />
                      </Link>
                      {u.id !== user.id && (
                        <form action={deleteUser}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="name" value={u.full_name} />
                          <ConfirmSubmit
                            variant="link"
                            ariaLabel={`Hapus ${u.full_name}`}
                            className="grid size-8 place-items-center rounded-md text-muted hover:bg-canvas hover:text-danger hover:no-underline"
                            title="Hapus pengguna ini?"
                            message={`Akun ${u.full_name} beserta progres belajar, nilai, dan sertifikatnya akan dihapus permanen.`}
                            confirmLabel="Ya, Hapus User"
                          >
                            <LibIcon name="x" size={16} />
                          </ConfirmSubmit>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={list.length} basePath="/admin/users" params={base} noun="users" />
      </Card>
      {modal}
    </PageLayout>
  );
}

function Stat({ icon, tone, value, label }: { icon: LibIconName; tone: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
      <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg text-white", tone)}>
        <LibIcon name={icon} size={20} />
      </span>
      <div>
        <p className="text-xl font-bold text-ink">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}
