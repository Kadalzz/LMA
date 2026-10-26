import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("resources").select("file_url").eq("id", id).maybeSingle();
  if (!data) return new NextResponse("Not found", { status: 404 });
  await supabase.rpc("increment_resource_download", { p_id: id });
  const url = await signedUrl("resources", data.file_url, 600);
  if (!url) return new NextResponse("File unavailable", { status: 404 });
  return NextResponse.redirect(url);
}
