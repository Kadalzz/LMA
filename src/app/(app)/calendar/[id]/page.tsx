import { redirect } from "next/navigation";

export default async function EditEvent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/calendar?edit=${id}`);
}
