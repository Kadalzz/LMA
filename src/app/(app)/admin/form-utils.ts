import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const requireStaff = () => requireRole(["admin", "instructor"]);
export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const opt = (fd: FormData, k: string) => str(fd, k) || null;
export const num = (fd: FormData, k: string, d = 0) => {
  const n = Number(fd.get(k));
  return Number.isFinite(n) ? n : d;
};
export const go = (path: string, kind: "ok" | "error", msg: string): never =>
  redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);

export async function removeById(table: string, fd: FormData) {
  const supabase = await createClient();
  await supabase.from(table).delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}
