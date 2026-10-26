import type { Metadata } from "next";
import Link from "next/link";
import { Download, GraduationCap, Plus, ShieldCheck, Upload, UserCheck, UserX, Users } from "lucide-react";
import { ServiceKeyNotice } from "@/components/layout/AdminNotice";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { LinkButton, buttonClass } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FilterBar } from "@/components/ui/FilterBar";
import { Flash } from "@/components/ui/Flash";
import { SubmitButton } from "@/components/ui/Form";
import { PageHeader } from "@/components/ui/PageHeader";
import { Pagination, pageParam, paginate } from "@/components/ui/Pagination";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { isAdminApiConfigured } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { ROLE_LABEL, type Role } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { setUserActive } from "./actions";

export const metadata: Metadata = { title: "User Management" };

const ROLE_BADGE: Record<Role, "blue" | "green" | "orange"> = { learner: "blue", instructor: "green", admin: "orange" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; status?: string; department?: string; page?: string; ok?: string; error?: string }>;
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

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="User Management" description="Add, edit, and manage users and their roles." />
      <Flash ok={sp.ok} error={sp.error} />
      {!isAdminApiConfigured && <ServiceKeyNotice />}
      <div className="grid gap-3 sm:grid-cols-3 2xl:grid-cols-6">
        <Stat icon={<Users className="size-5" />} tone="bg-primary" value={all.length} label="Total Users" />
        <Stat icon={<GraduationCap className="size-5" />} tone="bg-primary" value={all.filter((u) => u.role === "learner").length} label="Learners" />
        <Stat icon={<UserCheck className="size-5" />} tone="bg-success" value={all.filter((u) => u.role === "instructor").length} label="Instructors" />
        <Stat icon={<ShieldCheck className="size-5" />} tone="bg-accent" value={all.filter((u) => u.role === "admin").length} label="Administrators" />
        <Stat icon={<UserCheck className="size-5" />} tone="bg-success" value={all.filter((u) => u.is_active).length} label="Active" />
        <Stat icon={<UserX className="size-5" />} tone="bg-danger" value={all.filter((u) => !u.is_active).length} label="Inactive" />
      </div>
      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <FilterBar
              placeholder="Search users by name or email..."
              selects={[
                { name: "role", label: "All Roles", options: (Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] })) },
                { name: "department", label: "All Departments", options: departments.map((d) => ({ value: d, label: d })) },
                { name: "status", label: "All Status", options: [{ value: "active", label: "Active" }, { value: "inactive", label: "Inactive" }] },
              ]}
            />
          </div>
          <a href="/admin/users/export" className={buttonClass({ variant: "outline" })}>
            <Download className="size-4" /> Export
          </a>
          <LinkButton href="/admin/users/import" variant="outline">
            <Upload className="size-4" /> Import
          </LinkButton>
          <LinkButton href="/admin/users/new">
            <Plus className="size-4" /> Add User
          </LinkButton>
        </div>
        {list.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>User</Th>
                <Th>Role</Th>
                <Th>Department</Th>
                <Th>Status</Th>
                <Th>Joined</Th>
                <Th className="text-right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {paginate(list, page, pageSize).map((u) => (
                <tr key={u.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={u.full_name} src={u.avatar_url} className="size-9 text-xs" />
                      <div>
                        <Link href={`/admin/users/${u.id}`} className="font-semibold text-ink hover:text-primary">
                          {u.full_name}
                        </Link>
                        <p className="text-xs text-muted">{u.email}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge variant={ROLE_BADGE[u.role as Role]}>{ROLE_LABEL[u.role as Role]}</Badge>
                  </Td>
                  <Td>{u.department ?? "-"}</Td>
                  <Td>
                    <Badge variant={u.is_active ? "green" : "gray"}>{u.is_active ? "Active" : "Inactive"}</Badge>
                  </Td>
                  <Td>{formatDate(u.created_at)}</Td>
                  <Td>
                    <div className="flex items-center justify-end gap-2">
                      <LinkButton href={`/admin/users/${u.id}`} variant="outline" size="sm">
                        Edit
                      </LinkButton>
                      {u.id !== user.id && (
                        <form action={setUserActive}>
                          <input type="hidden" name="id" value={u.id} />
                          <input type="hidden" name="value" value={String(!u.is_active)} />
                          <SubmitButton variant={u.is_active ? "soft" : "primary"} size="sm" pendingText="...">
                            {u.is_active ? "Deactivate" : "Activate"}
                          </SubmitButton>
                        </form>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <Pagination page={page} pageSize={pageSize} total={list.length} basePath="/admin/users" params={sp} noun="users" />
      </Card>
    </div>
  );
}

function Stat({ icon, tone, value, label }: { icon: React.ReactNode; tone: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-3.5">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl text-white ${tone}`}>{icon}</span>
      <div>
        <p className="text-xl font-bold text-ink">{value}</p>
        <p className="text-xs text-muted">{label}</p>
      </div>
    </div>
  );
}
