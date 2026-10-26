import { CircleHelp, FileText, Lightbulb, MessagesSquare } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

export type DiscussionType = "question" | "discussion" | "resource" | "feedback";

export const DISCUSSION_TYPE: Record<DiscussionType, { label: string; variant: "orange" | "green" | "blue" | "purple"; icon: typeof CircleHelp }> = {
  question: { label: "Question", variant: "orange", icon: CircleHelp },
  discussion: { label: "Discussion", variant: "green", icon: MessagesSquare },
  resource: { label: "Resource", variant: "blue", icon: FileText },
  feedback: { label: "Feedback", variant: "purple", icon: Lightbulb },
};

export function TypeBadge({ type }: { type: DiscussionType }) {
  const t = DISCUSSION_TYPE[type] ?? DISCUSSION_TYPE.discussion;
  const Icon = t.icon;
  return (
    <Badge variant={t.variant} className="gap-1">
      <Icon className="size-3.5" /> {t.label}
    </Badge>
  );
}

export function Tag({ children }: { children: React.ReactNode }) {
  return <span className="rounded-md bg-primary-light px-2 py-0.5 text-[11px] font-medium text-primary">{children}</span>;
}
