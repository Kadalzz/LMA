"use client";

import { useState } from "react";
import { Field } from "@/components/ui/Form";

export function PasswordModeFields() {
  const [mode, setMode] = useState("password");
  return (
    <div className="flex flex-col gap-3 md:col-span-2">
      <div className="flex flex-wrap gap-4 text-[13px]">
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="password" checked={mode === "password"} onChange={() => setMode("password")} className="accent-primary" />
          Set a password now
        </label>
        <label className="flex items-center gap-2">
          <input type="radio" name="mode" value="invite" checked={mode === "invite"} onChange={() => setMode("invite")} className="accent-primary" />
          Send an email invitation (user sets their own password)
        </label>
      </div>
      {mode === "password" && <Field label="Temporary password" name="password" type="text" minLength={8} required hint="Minimum 8 characters. Share it with the user securely." />}
    </div>
  );
}
