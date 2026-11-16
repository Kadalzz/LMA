"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { LibIcon } from "./Icon";

export function ShareButton({ className }: { className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        const url = window.location.href;
        if (navigator.share) await navigator.share({ url }).catch(() => undefined);
        else await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
      className={cn("inline-flex h-9 items-center gap-2 rounded-md border border-line bg-white px-3.5 text-[13px] font-medium text-ink hover:border-primary", className)}
    >
      <LibIcon name={copied ? "check" : "share"} size={16} />
      {copied ? "Link disalin" : "Share"}
    </button>
  );
}
