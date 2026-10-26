import type { Metadata } from "next";
import Link from "next/link";
import { ContentTabs } from "@/components/admin/AdminTabs";
import { SessionForm } from "@/components/admin/SessionForm";
import { Badge } from "@/components/ui/Badge";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Flash } from "@/components/ui/Flash";
import { PageHeader } from "@/components/ui/PageHeader";
import { Table, Td, Th } from "@/components/ui/Table";
import { requireRole } from "@/lib/auth";
import { getStaff } from "@/lib/data/admin";
import { getCatalog, getCategories } from "@/lib/data/courses";
import { createClient } from "@/lib/supabase/server";
import { formatDate, formatTime } from "@/lib/utils";
import { saveSession } from "../content-actions";

export const metadata: Metadata = { title: "Live Session Management" };

export default async function AdminSessions({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  await requireRole(["admin", "instructor"]);
  const supabase = await createClient();
  const [{ data }, { data: counts }, courses, categories, staff] = await Promise.all([
    supabase.from("live_sessions").select("id, title, starts_at, ends_at, meeting_url, recording_url, instructor:profiles!live_sessions_instructor_id_fkey(full_name)").order("starts_at", { ascending: false }),
    supabase.rpc("live_session_counts"),
    getCatalog(true),
    getCategories(),
    getStaff(),
  ]);
  const countMap = new Map(((counts ?? []) as { session_id: string; registered: number }[]).map((c) => [c.session_id, Number(c.registered)]));
  const now = new Date().toISOString();

  return (
    <div className="flex flex-col gap-4">
      <PageHeader title="Live Session Management" description="Create live sessions, set schedules, manage registrations, attendance and recordings." />
      <ContentTabs active="sessions" />
      <Flash ok={sp.ok} error={sp.error} />
      <Card className="flex flex-col gap-3">
        <CardHeader title="Sessions" />
        {(data ?? []).length === 0 ? (
          <EmptyState title="No live sessions yet" />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Session</Th>
                <Th>Schedule (WIB)</Th>
                <Th>Instructor</Th>
                <Th>Registered</Th>
                <Th>Status</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((s) => {
                const status = s.ends_at < now ? "past" : s.starts_at <= now ? "live" : "upcoming";
                return (
                  <tr key={s.id}>
                    <Td>
                      <Link href={`/admin/live-sessions/${s.id}`} className="font-semibold text-primary hover:underline">
                        {s.title}
                      </Link>
                      {!s.meeting_url && status !== "past" && <p className="text-xs text-danger">Meeting link not set</p>}
                    </Td>
                    <Td>
                      {formatDate(s.starts_at)}
                      <br />
                      <span className="text-xs text-muted">
                        {formatTime(s.starts_at)} - {formatTime(s.ends_at)}
                      </span>
                    </Td>
                    <Td>{(s.instructor as unknown as { full_name: string } | null)?.full_name ?? "-"}</Td>
                    <Td>{countMap.get(s.id) ?? 0}</Td>
                    <Td>
                      {status === "past" ? (
                        <Badge variant={s.recording_url ? "green" : "gray"}>{s.recording_url ? "Recorded" : "Finished"}</Badge>
                      ) : status === "live" ? (
                        <Badge variant="red">Live now</Badge>
                      ) : (
                        <Badge variant="blue">Upcoming</Badge>
                      )}
                    </Td>
                    <Td className="text-right">
                      <LinkButton href={`/admin/live-sessions/${s.id}`} variant="outline" size="sm">
                        Manage
                      </LinkButton>
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
      <Card className="flex flex-col gap-3">
        <CardHeader title="Create Live Session" />
        <SessionForm action={saveSession} courses={courses} categories={categories} staff={staff} />
      </Card>
    </div>
  );
}
