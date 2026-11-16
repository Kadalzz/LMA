"use client";

import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { ActionForm, ActionFormAlert, Field, RetryLabel, SelectField, SubmitButton, Toggle, type FormAction } from "@/components/ui/Form";
import { Modal, ModalBody, ModalFooter } from "@/components/ui/Modal";
import { ROLE_LABEL, type Role } from "@/lib/types";

export interface UserValues {
  id: string;
  full_name: string;
  email: string;
  role: string;
  department: string | null;
  is_active: boolean;
}

export function UserModal({
  action,
  initial,
  departments,
  defaultRole,
  self,
  closeHref,
}: {
  action: FormAction;
  initial?: UserValues;
  departments: string[];
  defaultRole?: string;
  self?: boolean;
  closeHref: string;
}) {
  const [mode, setMode] = useState("invite");
  return (
    <Modal
      title={initial ? "Ubah User" : "Tambah User"}
      subtitle={initial ? initial.email : "Undangan login akan dikirim ke email pengguna"}
      icon={initial ? "edit" : "user"}
      closeHref={closeHref}
    >
      <ActionForm action={action}>
        <ModalBody>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <ActionFormAlert />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nama Lengkap" name="full_name" required defaultValue={initial?.full_name} />
            <Field label="Email" name="email" type="email" required defaultValue={initial?.email} disabled={Boolean(initial)} placeholder="nama@lmacontractor.com" />
            <SelectField
              label="Role"
              name="role"
              required
              disabled={self}
              defaultValue={initial?.role ?? defaultRole ?? ""}
              placeholder="Pilih role"
              options={(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ value: r, label: ROLE_LABEL[r] }))}
            />
            {self && <input type="hidden" name="role" value={initial?.role} />}
            <Field label="Departemen" name="department" list="departments" defaultValue={initial?.department ?? ""} placeholder="Contoh: Engineering" />
            <datalist id="departments">
              {departments.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>
          {initial ? (
            self ? (
              <input type="hidden" name="is_active" value="on" />
            ) : (
              <div className="rounded-lg bg-canvas px-3 py-2.5">
                <Toggle label="Akun Aktif" description="Pengguna nonaktif tidak bisa login ke LMA." name="is_active" defaultChecked={initial.is_active} />
              </div>
            )
          ) : (
            <div className="flex flex-col gap-3 rounded-lg bg-canvas px-3 py-2.5 text-[13px]">
              <label className="flex items-center gap-2">
                <input type="radio" name="mode" value="invite" checked={mode === "invite"} onChange={() => setMode("invite")} className="accent-primary" />
                Kirim undangan email (pengguna membuat password sendiri)
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" name="mode" value="password" checked={mode === "password"} onChange={() => setMode("password")} className="accent-primary" />
                Atur password sementara
              </label>
              {mode === "password" && <Field label="Password sementara" name="password" type="text" required hint="Minimal 8 karakter. Bagikan ke pengguna secara aman." />}
            </div>
          )}
        </ModalBody>
        <ModalFooter>
          <Link href={closeHref} scroll={false} className={buttonClass({ variant: "outline", className: "h-10" })}>
            Batal
          </Link>
          <SubmitButton className="h-10" pendingText="Menyimpan...">
            <RetryLabel label={initial ? "Simpan Perubahan" : mode === "invite" ? "Tambah & Kirim Undangan" : "Tambah User"} />
          </SubmitButton>
        </ModalFooter>
      </ActionForm>
    </Modal>
  );
}
