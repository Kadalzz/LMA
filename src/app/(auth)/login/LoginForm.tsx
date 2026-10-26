"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/utils";
import { login } from "../actions";

export function LoginForm({ next, notice }: { next: string; notice?: string }) {
  const [state, formAction, pending] = useActionState(login, undefined);
  const [remember, setRemember] = useState(true);
  const [ssoInfo, setSsoInfo] = useState(false);
  const fe = state?.fieldErrors;

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <input type="hidden" name="next" value={next} />

      {notice && !state && <Alert message={notice} />}
      {state?.error && <Alert message={state.error} />}
      {ssoInfo && <Alert message="Login SSO perusahaan belum diaktifkan. Silakan masuk dengan email & password." />}

      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nama@lmacontractor.com"
        defaultValue={state?.email}
        required
        error={fe?.email !== undefined ? fe.email || true : undefined}
      />
      <FormField
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Masukkan password"
        required
        error={fe?.password !== undefined ? fe.password || true : undefined}
      />

      <div className="flex items-center justify-between">
        <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink">
          <input
            type="checkbox"
            name="remember"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="peer sr-only"
          />
          <span
            className={cn(
              "grid size-[18px] place-items-center rounded border peer-focus-visible:ring-2 peer-focus-visible:ring-primary/30",
              remember ? "border-primary bg-primary" : "border-line bg-white",
            )}
          >
            {remember && <Icon src="/figma/icons/checkbox-check.svg" size={12} />}
          </span>
          Ingat saya
        </label>
        <Link href="/forgot-password" className="text-[13px] font-medium text-primary hover:underline">
          Lupa password?
        </Link>
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Memproses..." : "Masuk"}
      </Button>

      <div className="flex items-center gap-3">
        <span className="h-px flex-1 bg-line" />
        <span className="text-xs text-muted">atau</span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <Button type="button" variant="outline" size="lg" className="w-full" onClick={() => setSsoInfo(true)}>
        Masuk dengan SSO Perusahaan
      </Button>

      <p className="flex justify-center gap-1 text-[13px]">
        <span className="text-muted">Belum punya akun?</span>
        <a href="mailto:lms@lmacontractor.com" className="font-medium text-primary hover:underline">
          Hubungi Admin HR
        </a>
      </p>
    </form>
  );
}

export function Alert({ message }: { message: string }) {
  return (
    <div role="alert" className="flex items-center gap-2 rounded-lg bg-danger-light px-3.5 py-3">
      <Icon src="/figma/icons/alert-help.svg" size={18} />
      <p className="flex-1 text-[13px] font-medium text-danger">{message}</p>
    </div>
  );
}
