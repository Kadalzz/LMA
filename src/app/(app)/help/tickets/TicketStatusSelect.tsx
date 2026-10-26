"use client";

import { useTransition } from "react";
import { TICKET_STATUS } from "@/lib/data/help";
import { updateTicketStatus } from "../actions";

export function TicketStatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const fd = new FormData();
        fd.set("id", id);
        fd.set("status", e.target.value);
        start(() => updateTicketStatus(fd));
      }}
      className="h-9 rounded-lg border border-line bg-white px-3 text-[13px] font-medium text-ink"
    >
      {Object.entries(TICKET_STATUS).map(([value, s]) => (
        <option key={value} value={value}>
          {s.label}
        </option>
      ))}
    </select>
  );
}
