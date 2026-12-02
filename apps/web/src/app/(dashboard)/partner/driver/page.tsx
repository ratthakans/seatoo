import { redirect } from "next/navigation";

/** Old /partner/driver URL → the one role-based dashboard (D-1). */
export default function PartnerDriverRedirect() {
  redirect("/dashboard");
}
