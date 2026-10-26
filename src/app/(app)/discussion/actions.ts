"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

function readForm(formData: FormData) {
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
  return {
    title: String(formData.get("title") ?? "").trim(),
    body: String(formData.get("body") ?? "").trim(),
    type: String(formData.get("type") ?? "discussion"),
    course_id: String(formData.get("course_id") ?? "") || null,
    tags,
  };
}

function invalid(v: ReturnType<typeof readForm>) {
  if (v.title.length < 5) return "Title must be at least 5 characters.";
  if (v.body.length < 10) return "Description must be at least 10 characters.";
  return null;
}

export async function createDiscussion(formData: FormData) {
  const { user } = await requireUser();
  const v = readForm(formData);
  const err = invalid(v);
  if (err) redirect(`/discussion/new?type=${v.type}&error=${encodeURIComponent(err)}`);
  const supabase = await createClient();
  const { data, error } = await supabase.from("discussions").insert({ ...v, author_id: user.id }).select("id").single();
  if (error || !data) redirect(`/discussion/new?error=${encodeURIComponent("Failed to save. Please try again.")}`);
  revalidatePath("/discussion");
  redirect(`/discussion/${data.id}?ok=${encodeURIComponent("Discussion posted.")}`);
}

export async function updateDiscussion(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const v = readForm(formData);
  const err = invalid(v);
  if (err) redirect(`/discussion/${id}/edit?error=${encodeURIComponent(err)}`);
  const supabase = await createClient();
  const { error } = await supabase.from("discussions").update(v).eq("id", id);
  if (error) redirect(`/discussion/${id}/edit?error=${encodeURIComponent("Failed to save. Please try again.")}`);
  revalidatePath("/discussion");
  redirect(`/discussion/${id}?ok=${encodeURIComponent("Discussion updated.")}`);
}

export async function deleteDiscussion(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const supabase = await createClient();
  const { error } = await supabase.from("discussions").delete().eq("id", id);
  revalidatePath("/discussion");
  redirect(error ? `/discussion/${id}?error=${encodeURIComponent("Failed to delete.")}` : `/discussion?ok=${encodeURIComponent("Discussion deleted.")}`);
}

export async function addReply(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("discussion_id"));
  const body = String(formData.get("body") ?? "").trim();
  if (!body) redirect(`/discussion/${id}?error=${encodeURIComponent("Reply cannot be empty.")}`);
  const supabase = await createClient();
  await supabase.from("discussion_replies").insert({ discussion_id: id, author_id: user.id, body });
  revalidatePath(`/discussion/${id}`);
  redirect(`/discussion/${id}#replies`);
}

export async function deleteReply(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const discussionId = String(formData.get("discussion_id"));
  const supabase = await createClient();
  await supabase.from("discussion_replies").delete().eq("id", id);
  revalidatePath(`/discussion/${discussionId}`);
}

export async function toggleResolved(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id"));
  const value = formData.get("value") === "true";
  const supabase = await createClient();
  await supabase.from("discussions").update({ is_resolved: value }).eq("id", id);
  revalidatePath(`/discussion/${id}`);
  revalidatePath("/discussion");
}

export async function toggleBookmark(formData: FormData) {
  const { user } = await requireUser();
  const id = String(formData.get("id"));
  const on = formData.get("value") === "true";
  const supabase = await createClient();
  if (on) await supabase.from("discussion_bookmarks").upsert({ user_id: user.id, discussion_id: id }, { onConflict: "user_id,discussion_id" });
  else await supabase.from("discussion_bookmarks").delete().eq("user_id", user.id).eq("discussion_id", id);
  revalidatePath("/discussion");
  revalidatePath(`/discussion/${id}`);
}
