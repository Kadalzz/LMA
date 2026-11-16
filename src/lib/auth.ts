import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile, Role } from "@/lib/types";

export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, full_name, email, avatar_url, role, department, is_active, created_at")
    .eq("id", user.id)
    .single<Profile>();

  return {
    user,
    profile: profile ?? {
      id: user.id,
      full_name: user.email?.split("@")[0] ?? "User",
      email: user.email ?? "",
      avatar_url: null,
      role: "learner" as Role,
      department: null,
      is_active: true,
      created_at: user.created_at,
    },
  };
});

export async function requireUser() {
  const session = await getCurrentUser();
  if (!session) redirect("/login");
  if (!session.profile.is_active) redirect("/auth/signout?reason=inactive");
  return session;
}

export async function requireRole(roles: Role[]) {
  const session = await requireUser();
  if (!roles.includes(session.profile.role)) redirect("/dashboard?denied=1");
  return session;
}

export function isStaff(role: Role) {
  return role === "admin" || role === "instructor";
}
