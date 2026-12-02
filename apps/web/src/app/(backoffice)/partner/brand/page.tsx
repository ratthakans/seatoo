import { redirect } from "next/navigation";

/** Old /partner/brand URL → the one role-based dashboard (D-1). */
export default function PartnerBrandRedirect() {
  redirect("/dashboard");
}
