"use client";

import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { Button, buttonClass } from "./Button";

const control =
  "w-full rounded-lg border border-line bg-white px-3 text-[13px] text-ink outline-none placeholder:text-muted focus:border-primary";

function Label({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="flex gap-0.5 text-[13px] font-medium">
      <span className="text-ink">{label}</span>
      {required && <span className="text-danger">*</span>}
    </span>
  );
}

export function Field({
  label,
  required,
  hint,
  className,
  ...input
}: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <input required={required} className={cn(control, "h-10")} {...input} />
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function TextareaField({
  label,
  required,
  className,
  ...input
}: { label: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <textarea required={required} rows={4} className={cn(control, "py-2.5")} {...input} />
    </label>
  );
}

export function SelectField({
  label,
  required,
  options,
  placeholder,
  className,
  ...input
}: {
  label: string;
  options: { value: string; label: string }[];
  placeholder?: string;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <select required={required} className={cn(control, "h-10")} {...input}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function CheckboxField({
  label,
  description,
  ...input
}: { label: string; description?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-[18px] accent-primary" {...input} />
      <span className="flex flex-col">
        <span className="text-[13px] font-medium text-ink">{label}</span>
        {description && <span className="text-xs text-muted">{description}</span>}
      </span>
    </label>
  );
}

export function Toggle({ label, description, ...input }: { label: string; description?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col">
        <span className="text-[13px] font-medium text-ink">{label}</span>
        {description && <span className="text-xs text-muted">{description}</span>}
      </span>
      <span className="relative inline-flex shrink-0">
        <input type="checkbox" className="peer sr-only" {...input} />
        <span className="h-6 w-11 rounded-full bg-line transition-colors peer-checked:bg-primary" />
        <span className="absolute left-0.5 top-0.5 size-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

export function SubmitButton({
  children,
  pendingText = "Saving...",
  variant,
  size,
  className,
  intent,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: "primary" | "outline" | "soft" | "accent" | "danger";
  size?: "sm" | "md" | "lg";
  className?: string;
  intent?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <Button
      type="submit"
      name={intent ? "intent" : undefined}
      value={intent}
      variant={variant}
      size={size}
      disabled={pending}
      className={className}
    >
      {pending ? pendingText : children}
    </Button>
  );
}

export function ConfirmSubmit({
  children,
  message = "Are you sure?",
  className,
  variant = "outline",
}: {
  children: React.ReactNode;
  message?: string;
  className?: string;
  variant?: "primary" | "outline" | "soft" | "accent" | "danger" | "link";
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
      className={
        variant === "link"
          ? cn("text-sm font-medium text-danger hover:underline disabled:opacity-50", className)
          : buttonClass({ variant, className })
      }
    >
      {children}
    </button>
  );
}
