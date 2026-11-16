"use client";

import { createContext, useActionState, useContext, useRef, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";
import { Button, buttonClass, type ButtonVariant } from "./Button";
import { LibIcon } from "./Icon";
import { ConfirmDialog } from "./Modal";
import { Toast } from "./Toast";

const control = "w-full rounded-lg bg-white px-3 text-[13px] text-ink outline-none placeholder:text-muted";

function controlClass(error?: string) {
  return cn(control, error ? "border-[1.5px] border-danger" : "border border-line focus:border-primary");
}

function Label({ label, required }: { label: string; required?: boolean }) {
  return (
    <span className="flex gap-0.5 text-[13px] font-medium">
      <span className="text-ink">{label}</span>
      {required && <span className="text-danger">*</span>}
    </span>
  );
}

function Help({ hint, error }: { hint?: string; error?: string }) {
  if (error) return <span className="text-[11.5px] text-danger">{error}</span>;
  if (hint) return <span className="text-[11.5px] text-muted">{hint}</span>;
  return null;
}

export function FormAlert({ children, className }: { children?: React.ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <div role="alert" className={cn("flex items-center gap-2 rounded-lg border border-danger/40 bg-danger-light px-3 py-2.5 text-[12.5px] font-medium text-danger", className)}>
      <LibIcon name="help" size={14} className="shrink-0" />
      {children}
    </div>
  );
}

export function Field({
  label,
  required,
  hint,
  error,
  className,
  ...input
}: { label: string; hint?: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  error = useFieldError(input.name) ?? error;
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <input required={required} aria-invalid={Boolean(error)} className={cn(controlClass(error), "h-10")} {...input} />
      <Help hint={hint} error={error} />
    </label>
  );
}

export function TextareaField({
  label,
  required,
  hint,
  error,
  className,
  ...input
}: { label: string; hint?: string; error?: string } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  error = useFieldError(input.name) ?? error;
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <textarea required={required} rows={4} aria-invalid={Boolean(error)} className={cn(controlClass(error), "min-h-[88px] py-2.5")} {...input} />
      <Help hint={hint} error={error} />
    </label>
  );
}

export function SelectField({
  label,
  required,
  options,
  placeholder,
  hint,
  error,
  className,
  ...input
}: {
  label: string;
  options: { value: string; label: string }[];
  placeholder?: string;
  hint?: string;
  error?: string;
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  error = useFieldError(input.name) ?? error;
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <span className="relative">
        <select required={required} aria-invalid={Boolean(error)} className={cn(controlClass(error), "h-10 appearance-none pr-9")} {...input}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <LibIcon name="chevron-down" size={16} className="pointer-events-none absolute right-3 top-3 text-ink" />
      </span>
      <Help hint={hint} error={error} />
    </label>
  );
}

export function UploadField({
  label,
  required,
  hint,
  error,
  accept,
  name,
  formats = "PDF, DOCX, DWG, XLSX, ZIP · maks. 50 MB",
  current,
  className,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  accept?: string;
  name: string;
  formats?: string;
  current?: { name: string; meta?: string } | null;
  className?: string;
}) {
  error = useFieldError(name) ?? error;
  const [file, setFile] = useState<File | null>(null);
  const [keep, setKeep] = useState(Boolean(current));
  const input = useRef<HTMLInputElement>(null);
  const shown = file ? { name: file.name, meta: `${(file.size / 1024 / 1024).toFixed(1)} MB` } : keep ? current : null;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label label={label} required={required} />
      <input
        ref={input}
        type="file"
        name={name}
        accept={accept}
        required={required && !keep}
        className="sr-only"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      {current && <input type="hidden" name={`keep_${name}`} value={keep ? "1" : ""} />}
      {shown ? (
        <div className="flex items-center gap-3 rounded-[10px] border border-line bg-white px-3 py-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-danger-light text-danger">
            <LibIcon name="file" size={18} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="truncate text-[13px] font-medium text-navy-dark">{shown.name}</span>
            {shown.meta && <span className="text-xs text-muted">{shown.meta}</span>}
          </span>
          <button
            type="button"
            aria-label="Hapus file"
            className="shrink-0 text-ink hover:text-danger"
            onClick={() => {
              setFile(null);
              setKeep(false);
              if (input.current) input.current.value = "";
            }}
          >
            <LibIcon name="x" size={18} />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files?.[0];
            if (f && input.current) {
              const dt = new DataTransfer();
              dt.items.add(f);
              input.current.files = dt.files;
              setFile(f);
            }
          }}
          className={cn(
            "flex w-full flex-col items-center gap-1.5 rounded-[10px] border border-dashed bg-canvas py-5",
            error ? "border-danger" : "border-primary",
          )}
        >
          <span className="grid size-10 place-items-center rounded-full bg-primary-light text-primary">
            <LibIcon name="upload" size={20} />
          </span>
          <span className="text-[13px] font-medium text-navy-dark">Seret file ke sini atau klik untuk memilih</span>
          <span className="text-xs text-muted">{formats}</span>
        </button>
      )}
      <Help hint={hint} error={error} />
    </div>
  );
}

export function CheckboxField({
  label,
  description,
  ...input
}: { label: string; description?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-0.5 size-[18px] rounded accent-primary" {...input} />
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
        <span className="h-[22px] w-10 rounded-full bg-[#cfd6e2] transition-colors peer-checked:bg-success" />
        <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white shadow transition-transform peer-checked:translate-x-[18px]" />
      </span>
    </label>
  );
}

export type FormState = {
  error?: string;
  fields?: Record<string, string>;
  toast?: { title: string; message?: string };
  nonce?: number;
} | null;

export type FormAction = (prev: FormState, fd: FormData) => Promise<FormState>;

const FormStateContext = createContext<{ state: FormState; pending: boolean }>({ state: null, pending: false });

export function useFieldError(name?: string) {
  const { state } = useContext(FormStateContext);
  return name ? state?.fields?.[name] : undefined;
}

export function ActionForm({
  action,
  className,
  children,
}: {
  action: FormAction;
  className?: string;
  children: React.ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const [, startTransition] = useTransition();
  const [hidden, setHidden] = useState<number | undefined>();
  const toast = state?.toast && hidden !== state.nonce ? state.toast : null;
  return (
    <FormStateContext.Provider value={{ state, pending }}>
      <form
        noValidate
        className={className}
        onSubmit={(e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
          startTransition(() => formAction(fd));
        }}
      >
        {children}
      </form>
      {toast && (
        <div className="fixed right-4 top-24 z-60">
          <Toast type="error" title={toast.title} message={toast.message} onClose={() => setHidden(state?.nonce)} />
        </div>
      )}
    </FormStateContext.Provider>
  );
}

export function useFormFailed() {
  return Boolean(useContext(FormStateContext).state?.toast);
}

export function RetryLabel({ label }: { label: string }) {
  return useFormFailed() ? (
    <>
      <LibIcon name="reset" size={14} /> Coba Lagi
    </>
  ) : (
    <>{label}</>
  );
}

export function ActionFormAlert({ fallback }: { fallback?: string }) {
  const { state } = useContext(FormStateContext);
  const message = state?.error ?? (state?.fields && Object.keys(state.fields).length ? fallback ?? "Periksa kembali isian yang ditandai merah sebelum menyimpan." : undefined);
  return <FormAlert>{message}</FormAlert>;
}

export function SubmitButton({
  children,
  pendingText = "Menyimpan...",
  variant,
  size,
  className,
  intent,
}: {
  children: React.ReactNode;
  pendingText?: string;
  variant?: ButtonVariant;
  size?: "sm" | "md" | "lg";
  className?: string;
  intent?: string;
}) {
  const status = useFormStatus();
  const ctx = useContext(FormStateContext);
  const pending = status.pending || ctx.pending;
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
  title = "Hapus data ini?",
  message = "Data yang dihapus tidak bisa dikembalikan.",
  confirmLabel = "Ya, Hapus",
  tone = "danger",
  className,
  variant = "outline",
  ariaLabel,
  form,
}: {
  children: React.ReactNode;
  form?: string;
  title?: string;
  message?: React.ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "warning";
  className?: string;
  variant?: "primary" | "outline" | "soft" | "accent" | "danger" | "link";
  ariaLabel?: string;
}) {
  const { pending } = useFormStatus();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={ref}
        type="button"
        form={form}
        disabled={pending}
        aria-label={ariaLabel}
        onClick={() => setOpen(true)}
        className={
          variant === "link"
            ? cn("text-sm font-medium text-danger hover:underline disabled:opacity-50", className)
            : buttonClass({ variant, className })
        }
      >
        {children}
      </button>
      {open && (
        <ConfirmDialog
          title={title}
          message={message}
          confirmLabel={confirmLabel}
          tone={tone}
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            setOpen(false);
            ref.current?.form?.requestSubmit();
          }}
        />
      )}
    </>
  );
}
