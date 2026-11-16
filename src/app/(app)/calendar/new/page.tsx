import { redirect } from "next/navigation";

export default function NewEvent() {
  redirect("/calendar?new=1");
}
