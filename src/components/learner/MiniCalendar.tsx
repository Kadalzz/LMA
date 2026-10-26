"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function todayKey() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function key(y: number, m: number, d: number) {
  return `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function MiniCalendar({ eventDates }: { eventDates: string[] }) {
  const today = todayKey();
  const [cursor, setCursor] = useState(() => {
    const [y, m] = today.split("-").map(Number);
    return { y: y!, m: m! - 1 };
  });
  const events = new Set(eventDates);

  const firstWeekday = new Date(cursor.y, cursor.m, 1).getDay();
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const monthLabel = new Date(cursor.y, cursor.m, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  const shift = (delta: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + delta, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-line p-3">
      <div className="flex items-center justify-between">
        <button onClick={() => shift(-1)} aria-label="Bulan sebelumnya">
          <Icon src="/figma/icons/chevron-left.svg" size={18} />
        </button>
        <p className="text-[15px] font-bold text-ink">{monthLabel}</p>
        <button onClick={() => shift(1)} aria-label="Bulan berikutnya">
          <Icon src="/figma/icons/chevron-right.svg" size={18} />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {WEEKDAYS.map((d) => (
          <span key={d} className="grid h-7 place-items-center text-xs text-muted">
            {d}
          </span>
        ))}
        {Array.from({ length: firstWeekday }, (_, i) => (
          <span key={`blank-${i}`} className="h-7" />
        ))}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const k = key(cursor.y, cursor.m, day);
          const isEvent = events.has(k);
          const isToday = k === today;
          return (
            <span key={k} className="grid h-7 place-items-center">
              <span
                className={cn(
                  "grid size-[26px] place-items-center rounded-full text-xs",
                  isEvent ? "bg-accent text-white" : isToday ? "bg-primary-light text-primary" : "text-ink",
                )}
              >
                {day}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
