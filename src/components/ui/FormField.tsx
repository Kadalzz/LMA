import { cn } from "@/lib/utils";

export function FormField({
  label,
  required,
  error,
  className,
  ...input
}: {
  label: string;
  required?: boolean;
  error?: string | boolean;
} & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("flex w-full flex-col gap-1.5", className)}>
      <span className="flex gap-0.5 text-[13px] font-medium">
        <span className="text-ink">{label}</span>
        {required && <span className="text-danger">*</span>}
      </span>
      <input
        required={required}
        aria-invalid={Boolean(error)}
        className={cn(
          "h-10 w-full rounded-lg bg-white px-3 text-[13px] text-ink outline-none placeholder:text-muted",
          error ? "border-[1.5px] border-danger" : "border border-line focus:border-primary",
        )}
        {...input}
      />
      {typeof error === "string" && <span className="text-[11.5px] text-danger">{error}</span>}
    </label>
  );
}
