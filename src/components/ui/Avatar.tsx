import { cn, initials } from "@/lib/utils";

export function Avatar({
  name,
  src,
  className,
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  if (src) {
    return <img src={src} alt={name} className={cn("size-[52px] shrink-0 rounded-full object-cover", className)} />;
  }
  return (
    <div
      className={cn(
        "grid size-[52px] shrink-0 place-items-center rounded-full bg-primary-light text-[17px] font-bold text-primary",
        className,
      )}
    >
      {initials(name) || "U"}
    </div>
  );
}
