import { Field, SelectField, TextareaField } from "@/components/ui/Form";

export function LessonFields({
  initial,
}: {
  initial?: { title: string; type: string; content_url: string | null; body: string | null; duration_minutes: number };
}) {
  const external = initial?.content_url && /^https?:\/\//.test(initial.content_url) ? initial.content_url : "";
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <Field label="Lesson title" name="title" required defaultValue={initial?.title} />
      <div className="grid grid-cols-2 gap-3">
        <SelectField
          label="Type"
          name="type"
          defaultValue={initial?.type ?? "video"}
          options={[
            { value: "video", label: "Video" },
            { value: "pdf", label: "PDF" },
            { value: "text", label: "Text / Article" },
            { value: "file", label: "File download" },
          ]}
        />
        <Field label="Duration (min)" name="duration_minutes" type="number" min={0} defaultValue={initial?.duration_minutes ?? 10} />
      </div>
      <Field label="Video / file URL" name="content_url" defaultValue={external} placeholder="https://youtube.com/... (optional)" />
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-ink">Or upload a file</span>
        <input type="file" name="file" className="h-10 rounded-lg border border-line px-2 py-1.5 text-[13px] file:mr-3 file:rounded file:border-0 file:bg-primary-light file:px-3 file:py-1 file:text-primary" />
        {initial?.content_url && !external && <span className="text-xs text-muted">A file is already uploaded. Choose a new one to replace it.</span>}
      </label>
      <TextareaField label="Content / notes" name="body" rows={3} defaultValue={initial?.body ?? ""} className="md:col-span-2" />
    </div>
  );
}
