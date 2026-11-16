import { redirect } from "next/navigation";

export default function NewTicket() {
  redirect("/help?ticket=1");
}
