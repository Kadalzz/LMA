"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { hasFile, publicUrl, uploadFile } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";
import { fromLocalInput, slugify } from "@/lib/utils";

const STAFF = ["admin", "instructor"] as const;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const opt = (fd: FormData, k: string) => str(fd, k) || null;
const num = (fd: FormData, k: string, d = 0) => {
  const n = Number(fd.get(k));
  return Number.isFinite(n) ? n : d;
};
const go = (path: string, kind: "ok" | "error", msg: string): never => redirect(`${path}${path.includes("?") ? "&" : "?"}${kind}=${encodeURIComponent(msg)}`);

export async function saveCourse(fd: FormData) {
  await requireRole([...STAFF]);
  const id = str(fd, "id");
  const title = str(fd, "title");
  if (title.length < 3) go(id ? `/admin/courses/${id}` : "/admin/courses/new", "error", "Title is required.");
  const supabase = await createClient();
  const row: Record<string, unknown> = {
    title,
    slug: slugify(str(fd, "slug") || title),
    description: opt(fd, "description"),
    category_id: opt(fd, "category_id"),
    instructor_id: opt(fd, "instructor_id"),
    level: str(fd, "level") || "beginner",
    type: str(fd, "type") || "self_paced",
    status: str(fd, "status") || "draft",
    language: str(fd, "language") || "id",
    is_featured: fd.get("is_featured") === "on",
  };
  const thumb = fd.get("thumbnail");
  if (hasFile(thumb)) {
    const path = await uploadFile("thumbnails", "courses", thumb);
    row.thumbnail_url = await publicUrl("thumbnails", path);
  }
  const { data, error } = id
    ? await supabase.from("courses").update(row).eq("id", id).select("id").single()
    : await supabase.from("courses").insert(row).select("id").single();
  if (error || !data) go(id ? `/admin/courses/${id}` : "/admin/courses/new", "error", error?.code === "23505" ? "Slug is already used by another course." : (error?.message ?? "Failed to save."));
  revalidatePath("/", "layout");
  go(id ? `/admin/courses/${data!.id}` : `/admin/courses/${data!.id}/content`, "ok", id ? "Course saved." : "Course created. Now add modules and lessons.");
}

export async function setCourseStatus(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("courses").update({ status: str(fd, "status") }).eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function deleteCourse(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  const { error } = await supabase.from("courses").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go("/admin/courses", error ? "error" : "ok", error ? error.message : "Course deleted.");
}

export async function saveCategory(fd: FormData) {
  await requireRole([...STAFF]);
  const name = str(fd, "name");
  if (!name) go("/admin/courses", "error", "Category name is required.");
  const supabase = await createClient();
  const { error } = await supabase.from("categories").insert({ name, slug: slugify(name) });
  revalidatePath("/", "layout");
  go("/admin/courses", error ? "error" : "ok", error ? "Category already exists." : `Category "${name}" added.`);
}

export async function deleteCategory(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("categories").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function saveModule(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const back = `/admin/courses/${courseId}/content`;
  const title = str(fd, "title");
  if (!title) go(back, "error", "Module title is required.");
  const supabase = await createClient();
  if (id) {
    await supabase.from("modules").update({ title, description: opt(fd, "description") }).eq("id", id);
  } else {
    const { count } = await supabase.from("modules").select("id", { count: "exact", head: true }).eq("course_id", courseId);
    await supabase.from("modules").insert({ course_id: courseId, title, description: opt(fd, "description"), position: (count ?? 0) + 1 });
  }
  revalidatePath("/", "layout");
  go(back, "ok", id ? "Module updated." : "Module added.");
}

export async function moveModule(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const dir = num(fd, "dir");
  const supabase = await createClient();
  const { data } = await supabase.from("modules").select("id, position").eq("course_id", courseId).order("position");
  const list = data ?? [];
  const i = list.findIndex((m) => m.id === id);
  const j = i + dir;
  if (i >= 0 && j >= 0 && j < list.length) {
    await supabase.from("modules").update({ position: j + 1 }).eq("id", list[i]!.id);
    await supabase.from("modules").update({ position: i + 1 }).eq("id", list[j]!.id);
  }
  revalidatePath(`/admin/courses/${courseId}/content`);
}

export async function deleteModule(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("modules").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function saveLesson(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const moduleId = str(fd, "module_id");
  const id = str(fd, "id");
  const back = `/admin/courses/${courseId}/content`;
  const title = str(fd, "title");
  if (!title) go(back, "error", "Lesson title is required.");
  const supabase = await createClient();
  const row: Record<string, unknown> = {
    title,
    type: str(fd, "type") || "video",
    body: opt(fd, "body"),
    duration_minutes: Math.max(0, Math.round(num(fd, "duration_minutes"))),
  };
  const url = opt(fd, "content_url");
  if (url) row.content_url = url;
  const file = fd.get("file");
  if (hasFile(file)) {
    try {
      row.content_url = await uploadFile("course-content", courseId, file);
    } catch (e) {
      go(back, "error", `Upload failed: ${(e as Error).message}`);
    }
  }
  if (id) {
    await supabase.from("lessons").update(row).eq("id", id);
  } else {
    const { count } = await supabase.from("lessons").select("id", { count: "exact", head: true }).eq("module_id", moduleId);
    await supabase.from("lessons").insert({ ...row, module_id: moduleId, position: (count ?? 0) + 1 });
  }
  revalidatePath("/", "layout");
  go(back, "ok", id ? "Lesson updated." : "Lesson added.");
}

export async function deleteLesson(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("lessons").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}

export async function saveAssignment(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const back = id ? `/admin/courses/${courseId}/assignments/${id}` : `/admin/courses/${courseId}/assignments`;
  const title = str(fd, "title");
  if (!title) go(back, "error", "Title is required.");
  const supabase = await createClient();
  const row = {
    course_id: courseId,
    title,
    description: opt(fd, "description"),
    type: str(fd, "type") || "individual",
    due_at: fromLocalInput(fd.get("due_at")),
    max_score: Math.max(1, Math.round(num(fd, "max_score", 100))),
  };
  const { error } = id ? await supabase.from("assignments").update(row).eq("id", id) : await supabase.from("assignments").insert(row);
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : id ? "Assignment updated." : "Assignment created.");
}

export async function deleteAssignment(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const supabase = await createClient();
  await supabase.from("assignments").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go(`/admin/courses/${courseId}/assignments`, "ok", "Assignment deleted.");
}

export async function gradeSubmission(fd: FormData) {
  const { user } = await requireRole([...STAFF]);
  const back = str(fd, "back");
  const max = num(fd, "max_score", 100);
  const score = num(fd, "score", -1);
  if (score < 0 || score > max) go(back, "error", `Score must be between 0 and ${max}.`);
  const supabase = await createClient();
  const { error } = await supabase
    .from("assignment_submissions")
    .update({ score, feedback: opt(fd, "feedback"), status: "graded", graded_at: new Date().toISOString(), graded_by: user.id })
    .eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : "Submission graded. The learner has been notified.");
}

export async function saveQuiz(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const id = str(fd, "id");
  const title = str(fd, "title");
  const listPath = `/admin/courses/${courseId}/quizzes`;
  if (!title) go(id ? `${listPath}/${id}` : listPath, "error", "Title is required.");
  const supabase = await createClient();
  const row = {
    course_id: courseId,
    title,
    description: opt(fd, "description"),
    time_limit_minutes: Math.max(1, Math.round(num(fd, "time_limit_minutes", 30))),
    passing_score: Math.min(100, Math.max(0, Math.round(num(fd, "passing_score", 70)))),
    due_at: fromLocalInput(fd.get("due_at")),
    is_published: fd.get("is_published") === "on",
  };
  const { data, error } = id
    ? await supabase.from("quizzes").update(row).eq("id", id).select("id").single()
    : await supabase.from("quizzes").insert(row).select("id").single();
  revalidatePath("/", "layout");
  if (error || !data) go(listPath, "error", error?.message ?? "Failed to save.");
  go(`${listPath}/${data!.id}`, "ok", id ? "Quiz updated." : "Quiz created. Add the questions below.");
}

export async function deleteQuiz(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const supabase = await createClient();
  await supabase.from("quizzes").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
  go(`/admin/courses/${courseId}/quizzes`, "ok", "Quiz deleted.");
}

export async function saveQuestion(fd: FormData) {
  await requireRole([...STAFF]);
  const back = str(fd, "back");
  const quizId = str(fd, "quiz_id");
  const id = str(fd, "id");
  const question = str(fd, "question");
  const options = fd.getAll("options").map((o) => String(o).trim()).filter(Boolean);
  const correct = num(fd, "correct", -1);
  if (!question || options.length < 2) go(back, "error", "A question needs text and at least two options.");
  if (correct < 0 || correct >= options.length) go(back, "error", "Choose the correct answer among the filled options.");
  const supabase = await createClient();
  let questionId = id;
  if (id) {
    await supabase.from("quiz_questions").update({ question, options, points: Math.max(1, num(fd, "points", 1)) }).eq("id", id);
  } else {
    const { count } = await supabase.from("quiz_questions").select("id", { count: "exact", head: true }).eq("quiz_id", quizId);
    const { data } = await supabase
      .from("quiz_questions")
      .insert({ quiz_id: quizId, question, options, points: Math.max(1, num(fd, "points", 1)), position: (count ?? 0) + 1 })
      .select("id")
      .single();
    questionId = data?.id ?? "";
  }
  if (questionId) await supabase.from("quiz_answer_keys").upsert({ question_id: questionId, correct_option: correct });
  revalidatePath(back);
  go(back, "ok", id ? "Question updated." : "Question added.");
}

export async function deleteQuestion(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("quiz_questions").delete().eq("id", str(fd, "id"));
  revalidatePath(str(fd, "back"));
}

export async function enrollLearner(fd: FormData) {
  await requireRole([...STAFF]);
  const courseId = str(fd, "course_id");
  const back = `/admin/courses/${courseId}/learners`;
  const userId = str(fd, "user_id");
  if (!userId) go(back, "error", "Choose a learner.");
  const supabase = await createClient();
  const { error } = await supabase.from("enrollments").upsert({ course_id: courseId, user_id: userId }, { onConflict: "user_id,course_id" });
  revalidatePath("/", "layout");
  go(back, error ? "error" : "ok", error ? error.message : "Learner enrolled.");
}

export async function removeEnrollment(fd: FormData) {
  await requireRole([...STAFF]);
  const supabase = await createClient();
  await supabase.from("enrollments").delete().eq("id", str(fd, "id"));
  revalidatePath("/", "layout");
}
