"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Button, LinkButton } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { requestPasswordReset } from "../actions";
import { Alert } from "../login/LoginForm";

const RESEND_SECONDS = 60;

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, undefined);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!state?.sentAt) return;
    setLeft(RESEND_SECONDS);
    const timer = setInterval(() => setLeft((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(timer);
  }, [state?.sentAt]);

  if (state?.sentTo) {
    return (
      <form action={formAction} className="flex flex-col gap-5">
        <input type="hidden" name="email" value={state.sentTo} />
        <div className="flex flex-col gap-1.5 pt-6">
          <h1 className="text-[28px] font-bold text-navy-dark">Cek email kamu</h1>
          <p className="text-[15px] text-muted">
            Link reset password sudah dikirim ke {state.sentTo}. Link berlaku selama 30 menit.
          </p>
        </div>
        <LinkButton href="/login" size="lg" className="w-full">
          Kembali ke Halaman Masuk
        </LinkButton>
        <p className="text-center text-[13px] text-muted">
          Tidak menerima email?{" "}
          <button type="submit" disabled={left > 0 || pending} className="font-semibold text-ink disabled:cursor-default">
            Kirim ulang{left > 0 && ` (00:${String(left).padStart(2, "0")})`}
          </button>
        </p>
      </form>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-5" noValidate>
      <Link href="/login" className="whitespace-pre text-[13px] font-medium text-primary hover:underline">
        {"←  Kembali ke halaman masuk"}
      </Link>
      <div className="flex flex-col gap-1.5 pt-6">
        <h1 className="text-[28px] font-bold text-navy-dark">Lupa password?</h1>
        <p className="text-[15px] text-muted">
          Masukkan email karyawan kamu. Kami akan mengirim link untuk membuat password baru.
        </p>
      </div>
      {state?.error && <Alert message={state.error} />}
      <FormField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="nama@lmacontractor.com"
        required
        error={Boolean(state?.error)}
      />
      <Button type="submit" size="lg" className="w-full" disabled={pending}>
        {pending ? "Memproses..." : "Kirim Link Reset"}
      </Button>
    </form>
  );
}
