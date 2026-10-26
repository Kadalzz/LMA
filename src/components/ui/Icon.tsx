import { cn } from "@/lib/utils";

export function Icon({ src, size, className }: { src: string; size: number; className?: string }) {
  return <img src={src} alt="" width={size} height={size} className={cn("block shrink-0", className)} />;
}

export function MaskIcon({ src, size, className }: { src: string; size: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn("block shrink-0 bg-current", className)}
      style={{
        width: size,
        height: size,
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
      }}
    />
  );
}
