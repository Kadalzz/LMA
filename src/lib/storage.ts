import { createClient } from "@/lib/supabase/server";

export type Bucket = "avatars" | "course-content" | "resources" | "submissions" | "thumbnails";

export function isExternal(path: string | null | undefined) {
  return Boolean(path && /^https?:\/\//.test(path));
}

export async function signedUrl(bucket: Bucket, path: string | null | undefined, expiresIn = 3600) {
  if (!path) return null;
  if (isExternal(path)) return path;
  const supabase = await createClient();
  const { data } = await supabase.storage.from(bucket).createSignedUrl(path, expiresIn);
  return data?.signedUrl ?? null;
}

export async function uploadFile(bucket: Bucket, folder: string, file: File) {
  const supabase = await createClient();
  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const path = `${folder}/${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw new Error(error.message);
  return path;
}

export async function publicUrl(bucket: Bucket, path: string) {
  const supabase = await createClient();
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

export function hasFile(value: FormDataEntryValue | null): value is File {
  return value instanceof File && value.size > 0;
}

export function formatBytes(bytes: number | null | undefined) {
  if (!bytes) return "-";
  const units = ["B", "KB", "MB", "GB"];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(n < 10 && i > 0 ? 1 : 0)} ${units[i]}`;
}
