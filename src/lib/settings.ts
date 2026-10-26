import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface AppSettings {
  organization: { name: string; website: string; email: string; address: string };
  branding: { primary_color: string; secondary_color: string };
  preferences: {
    language: string;
    timezone: string;
    items_per_page: number;
    guest_access: boolean;
    maintenance_mode: boolean;
  };
  email_notifications: Record<string, boolean>;
  defaults: {
    course_visibility: string;
    enrollment_type: string;
    certificate_enabled: boolean;
    course_category: string;
    user_role: string;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  organization: {
    name: "PT. Lancarjaya Mandiri Abadi",
    website: "www.lmacontractor.com",
    email: "lms@lmacontractor.com",
    address: "Bekasi, Indonesia",
  },
  branding: { primary_color: "#1565e0", secondary_color: "#ff8a00" },
  preferences: {
    language: "en-US",
    timezone: "Asia/Jakarta",
    items_per_page: 10,
    guest_access: false,
    maintenance_mode: false,
  },
  email_notifications: {
    new_enrollment: true,
    assignment_due: true,
    quiz_result: true,
    certificate: true,
    announcement: true,
  },
  defaults: {
    course_visibility: "private",
    enrollment_type: "self",
    certificate_enabled: true,
    course_category: "general-skills",
    user_role: "learner",
  },
};

export const getSettings = cache(async (): Promise<AppSettings> => {
  const supabase = await createClient();
  const { data } = await supabase.from("app_settings").select("key, value");
  const merged = structuredClone(DEFAULT_SETTINGS) as unknown as Record<string, Record<string, unknown>>;
  for (const row of data ?? []) {
    if (row.key in merged) merged[row.key] = { ...merged[row.key], ...(row.value as Record<string, unknown>) };
  }
  return merged as unknown as AppSettings;
});
