import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { LinkButton } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { LibIcon } from "@/components/ui/Icon";
import { PageHeader, PageLayout } from "@/components/ui/PageHeader";
import { Tabs } from "@/components/ui/Tabs";
import { requireUser } from "@/lib/auth";
import { getAttemptReview } from "@/lib/data/quizzes-review";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Review Jawaban" };

type Filter = "all" | "right" | "wrong";

export default async function QuizReview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; attemptId: string }>;
  searchParams: Promise<{ show?: Filter }>;
}) {
  const { id, attemptId } = await params;
  const show: Filter = (await searchParams).show ?? "all";
  const { user } = await requireUser();
  const data = await getAttemptReview(id, attemptId, user.id);
  if (!data) notFound();
  const { quiz, items, right, score } = data;
  const base = `/quizzes/${id}/result/${attemptId}`;
  if (!data.reviewable) redirect(base);
  const list = items.filter((x) => show === "all" || (show === "right" ? x.ok : !x.ok));

  return (
    <PageLayout
      header={
        <PageHeader
          title="Review Jawaban"
          description={`Skor ${score} / 100 · ${right} benar, ${items.length - right} salah`}
          crumbs={[{ label: "Quizzes", href: "/quizzes" }, { label: quiz.title, href: `/quizzes/${id}` }, { label: "Review" }]}
        />
      }
      aside={
        <Card className="flex flex-col gap-4">
          <CardHeader title="Ringkasan" size="md" />
          <div className="grid grid-cols-5 gap-2">
            {items.map((x) => (
              <a
                key={x.id}
                href={`#soal-${x.no}`}
                className={cn("grid h-10 place-items-center rounded-lg text-sm font-semibold", x.ok ? "bg-success-light text-success" : "bg-danger-light text-danger")}
              >
                {x.no}
              </a>
            ))}
          </div>
          <LinkButton href={base} variant="outline" className="h-10">
            Kembali ke Hasil
          </LinkButton>
        </Card>
      }
    >
      <Card className="py-3">
        <Tabs
          className="border-0"
          items={[
            { label: "Semua", href: base + "/review", active: show === "all", count: items.length },
            { label: "Benar", href: base + "/review?show=right", active: show === "right", count: right },
            { label: "Salah", href: base + "/review?show=wrong", active: show === "wrong", count: items.length - right },
          ]}
        />
      </Card>
      {list.map((x) => (
        <Card key={x.id} className="flex scroll-mt-24 flex-col gap-3">
          <div id={`soal-${x.no}`} className="flex gap-2">
            <span className="rounded-md bg-primary-light px-2 py-1 text-xs font-medium text-primary">Soal {x.no}</span>
            <span className={cn("flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium", x.ok ? "bg-success-light text-success" : "bg-danger-light text-danger")}>
              <LibIcon name={x.ok ? "check" : "x"} size={12} /> {x.ok ? "Benar" : "Salah"}
            </span>
          </div>
          <p className="text-[15px] text-ink">{x.question}</p>
          {x.mine === undefined ? (
            <Row tone="wrong">Tidak dijawab</Row>
          ) : (
            <Row tone={x.ok ? "right" : "wrong"}>Jawabanmu: {x.options[x.mine]}</Row>
          )}
          {!x.ok && x.key !== undefined && <Row tone="right">Jawaban benar: {x.options[x.key]}</Row>}
        </Card>
      ))}
      {list.length === 0 && (
        <Card className="text-center text-[13px] text-muted">
          Tidak ada soal di kategori ini. <Link href={`${base}/review`} className="font-medium text-primary">Lihat semua</Link>
        </Card>
      )}
    </PageLayout>
  );
}

function Row({ tone, children }: { tone: "right" | "wrong"; children: React.ReactNode }) {
  return (
    <p className={cn("flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px]", tone === "right" ? "bg-success-light text-success" : "bg-danger-light text-danger")}>
      <LibIcon name={tone === "right" ? "check" : "x"} size={14} />
      {children}
    </p>
  );
}
