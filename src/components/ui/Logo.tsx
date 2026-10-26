import Image from "next/image";
import { cn } from "@/lib/utils";

export function LogoMark({
  size = 64,
  faded = false,
  className,
}: {
  size?: number;
  faded?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn("relative block shrink-0 overflow-hidden rounded-full bg-white", className)}
      style={{ width: size, height: size }}
    >
      <Image src="/figma/logo-mark.png" alt="LMA" fill sizes={`${size}px`} className="object-cover" priority />
      {faded && <span className="absolute inset-0 bg-white/20" />}
    </span>
  );
}

export function LogoFull({ faded = false, className }: { faded?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <LogoMark faded={faded} />
      <span className="text-[42px] font-extrabold leading-none tracking-[-0.84px] text-navy">LMA</span>
      <span className="h-11 w-px bg-line" />
      <span className="whitespace-nowrap text-[19px] font-bold leading-[23px] text-ink">
        Learning
        <br />
        Management System
      </span>
    </div>
  );
}
