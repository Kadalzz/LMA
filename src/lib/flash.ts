import { redirect } from "next/navigation";

export function flash(path: string, kind: "ok" | "error", title: string, detail?: string): never {
  const params = new URLSearchParams({ [kind]: title });
  if (detail) params.set("detail", detail);
  redirect(`${path}${path.includes("?") ? "&" : "?"}${params.toString()}`);
}
