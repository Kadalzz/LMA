"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, Field, RetryLabel, SubmitButton, useFieldError, type FormAction } from "@/components/ui/Form";
import { LibIcon } from "@/components/ui/Icon";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";
import { cn } from "@/lib/utils";

export function EditProfileModal({
  action,
  profile,
  closeHref,
}: {
  action: FormAction;
  profile: { full_name: string; email: string; department: string | null; avatar_url: string | null };
  closeHref: string;
}) {
  return (
    <Modal title="Edit Profil" subtitle="Perbarui informasi pribadimu" icon="edit" closeHref={closeHref}>
      <ActionForm action={action}>
        <ModalBody>
          <ActionFormAlert />
          <AvatarPicker name={profile.full_name} src={profile.avatar_url} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama Lengkap" name="full_name" required defaultValue={profile.full_name} />
            <Field label="Departemen" name="department" defaultValue={profile.department ?? ""} placeholder="Contoh: Engineering" />
            <Field label="Email" name="email_ro" defaultValue={profile.email} disabled hint="Email kantor tidak bisa diubah" className="sm:col-span-2" />
          </div>
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Menyimpan...">
            <RetryLabel label="Simpan Perubahan" />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}

function AvatarPicker({ name, src }: { name: string; src: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(src);
  const [removed, setRemoved] = useState(false);
  const error = useFieldError("avatar");
  return (
    <div className="flex items-center gap-4">
      <Avatar name={name} src={removed ? null : preview} className="size-14 text-base" />
      <div className="flex flex-col gap-1.5">
        <div className="flex gap-2">
          <button type="button" onClick={() => input.current?.click()} className={buttonClass({ variant: "outline", size: "sm" })}>
            Ganti Foto
          </button>
          <button
            type="button"
            onClick={() => {
              setRemoved(true);
              if (input.current) input.current.value = "";
            }}
            className={buttonClass({ variant: "soft", size: "sm" })}
          >
            Hapus
          </button>
        </div>
        <span className={cn("text-[11.5px]", error ? "text-danger" : "text-muted")}>{error ?? "JPG atau PNG, maks. 2 MB"}</span>
      </div>
      <input
        ref={input}
        type="file"
        name="avatar"
        accept="image/png,image/jpeg"
        className="sr-only"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            setPreview(URL.createObjectURL(f));
            setRemoved(false);
          }
        }}
      />
      <input type="hidden" name="remove_avatar" value={removed ? "1" : ""} />
    </div>
  );
}

export function PasswordModal({ action, closeHref }: { action: FormAction; closeHref: string }) {
  const [pw, setPw] = useState("");
  const rules = [
    { ok: pw.length >= 8, label: "Minimal 8 karakter" },
    { ok: /[a-z]/.test(pw) && /[A-Z]/.test(pw), label: "Mengandung huruf besar & kecil" },
    { ok: /\d/.test(pw), label: "Mengandung angka" },
  ];
  return (
    <Modal title="Ganti Password" subtitle="Gunakan minimal 8 karakter dengan huruf dan angka" icon="lock" closeHref={closeHref}>
      <ActionForm action={action}>
        <ModalBody>
          <ActionFormAlert fallback="Periksa kembali isian yang ditandai merah." />
          <Field label="Password Lama" name="current" type="password" required autoComplete="current-password" />
          <Field label="Password Baru" name="password" type="password" required autoComplete="new-password" onChange={(e) => setPw(e.target.value)} />
          <Field label="Konfirmasi Password Baru" name="confirm" type="password" required autoComplete="new-password" />
          <ul className="flex flex-col gap-1.5 rounded-lg bg-canvas px-3 py-2.5 text-xs">
            {rules.map((r) => (
              <li key={r.label} className={cn("flex items-center gap-2", r.ok ? "text-success" : "text-muted")}>
                <span className={cn("grid size-4 place-items-center rounded-full", r.ok ? "bg-success text-white" : "bg-line")}>
                  {r.ok && <LibIcon name="check" size={10} />}
                </span>
                {r.label}
              </li>
            ))}
          </ul>
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Menyimpan...">
            <RetryLabel label="Simpan Password" />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}
