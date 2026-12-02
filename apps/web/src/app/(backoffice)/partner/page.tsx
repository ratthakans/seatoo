import { redirect } from "next/navigation";

/** Old partner hub URL → the one role-based dashboard (D-1). */
export default function PartnerRedirect() {
  redirect("/dashboard");
}
