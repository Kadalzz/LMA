import { cn } from "@/lib/utils";

export function Icon({ src, size, className }: { src: string; size: number; className?: string }) {
  return <img src={src} alt="" width={size} height={size} className={cn("block shrink-0", className)} />;
}

export type LibIconName =
  | "home" | "book-open" | "graduation" | "route" | "video" | "clipboard" | "check-square" | "award" | "message"
  | "calendar" | "folder" | "help" | "user" | "users" | "edit" | "chart" | "settings" | "bell" | "search" | "grid"
  | "chevron-down" | "chevron-right" | "chevron-left" | "arrow-right" | "clock" | "file" | "download" | "star"
  | "check" | "lock" | "play" | "eye" | "plus" | "filter" | "bookmark" | "list" | "image" | "mail" | "phone"
  | "heart" | "share" | "more" | "megaphone" | "shield" | "reset" | "link" | "database" | "trending" | "palette"
  | "lightbulb" | "hourglass" | "x" | "upload" | "radio";

export function LibIcon({ name, size = 24, className }: { name: LibIconName; size?: number; className?: string }) {
  return <MaskIcon src={`/figma/icons/lib/${name}.svg`} size={size} className={className} />;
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
