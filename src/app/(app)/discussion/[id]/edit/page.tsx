import { redirect } from "next/navigation";

export default async function EditDiscussion({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/discussion?edit=${id}`);
}
