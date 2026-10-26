"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { updatePassword } from "../actions";
import { Alert } from "../login/LoginForm";

export function ResetPasswordForm() {
  const [state, formAction, pending] = useActionState(updatePassword, undefined);

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <div className="flex flex-col gap-1.5 pt-6">
        <h1 className="text-[28px] font-bold text-navy-dark">Buat password baru</h1>
        <p className="text-[15px] text-muted">Gunakan minimal 8 karakter.</p>
      </div>
      {state?.error && <Alert message={state.error} />}
      <FormField
        label="Password baru"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        error={state?.fieldErrors?.password}
      />
      <FormField
        label="Konfirmasi password"
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        error={state?.fieldErrors?.confirm}
      />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Memproses..." : "Simpan Password"}
      </Button>
    </form>
  );
}
