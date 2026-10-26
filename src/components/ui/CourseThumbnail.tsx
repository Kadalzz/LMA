import { cn } from "@/lib/utils";
import { Icon } from "./Icon";

const SCENES = {
  road: { bg: "from-[#9cc7e8] via-[#5e9a57] via-55% to-[#3e6e3a]", icon: "/figma/icons/thumb-image.svg" },
  building: { bg: "from-[#bfd7ee] via-[#c98a4a] via-60% to-[#6b4a2b]", icon: "/figma/icons/thumb-image.svg" },
  data: { bg: "from-[#1b2433] via-[#2c3e5c] via-60% to-[#6d4ae0]", icon: "/figma/icons/thumb-chart.svg" },
  mining: { bg: "from-[#e2c6a2] via-[#b8865a] via-50% to-[#7a5434]", icon: "/figma/icons/thumb-trending.svg" },
} as const;

export type ThumbnailScene = keyof typeof SCENES;

const SCENE_BY_CATEGORY: Record<string, ThumbnailScene> = {
  "civil-infrastructure": "road",
  "bim-digital-engineering": "building",
  "it-data": "data",
  mining: "mining",
};

export function sceneForCategory(slug?: string | null): ThumbnailScene {
  return (slug && SCENE_BY_CATEGORY[slug]) || "road";
}

export function CourseThumbnail({
  src,
  alt,
  scene = "road",
  className,
}: {
  src: string | null;
  alt: string;
  scene?: ThumbnailScene;
  className?: string;
}) {
  if (src) {
    return <img src={src} alt={alt} className={cn("object-cover", className)} />;
  }
  const s = SCENES[scene];
  return (
    <div className={cn("relative overflow-hidden bg-linear-to-b", s.bg, className)}>
      <span className="absolute left-[53.6%] top-[47.4%] h-[7px] w-[125%] -translate-x-1/2 -translate-y-1/2 -rotate-10 bg-white/30" />
      <Icon src={s.icon} size={28} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" />
    </div>
  );
}
