import { redirect } from "next/navigation";

/** Old /partner/pier URL → the one role-based dashboard (D-1). */
export default function PartnerPierRedirect() {
  redirect("/dashboard");
}
