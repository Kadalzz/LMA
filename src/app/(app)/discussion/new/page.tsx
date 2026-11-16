import { redirect } from "next/navigation";

export default async function NewDiscussion({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  redirect(`/discussion?new=1${type ? `&type=${encodeURIComponent(type)}` : ""}`);
}
