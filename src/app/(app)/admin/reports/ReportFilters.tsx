"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";

type Option = { value: string; label: string };

export function ReportFilters({ from, to, categories, departments }: { from: string; to: string; categories: Option[]; departments: Option[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        const next = new URLSearchParams();
        for (const [k, v] of fd.entries()) if (v) next.set(k, String(v));
        router.push(`${pathname}?${next.toString()}`);
      }}
    >
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        From
        <input type="date" name="from" defaultValue={from} className="h-10 rounded-lg border border-line px-3 text-sm text-ink" />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        To
        <input type="date" name="to" defaultValue={to} className="h-10 rounded-lg border border-line px-3 text-sm text-ink" />
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Category
        <select name="category" defaultValue={params.get("category") ?? ""} className="h-10 min-w-44 rounded-lg border border-line bg-white px-3 text-sm text-ink">
          <option value="">All Course Categories</option>
          {categories.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-xs font-medium text-muted">
        Department
        <select name="department" defaultValue={params.get("department") ?? ""} className="h-10 min-w-44 rounded-lg border border-line bg-white px-3 text-sm text-ink">
          <option value="">All Departments</option>
          {departments.map((d) => (
            <option key={d.value} value={d.value}>
              {d.label}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit" className="h-10">
        Apply
      </Button>
      <Button type="button" variant="outline" className="h-10" onClick={() => router.push(pathname)}>
        Reset
      </Button>
    </form>
  );
}
