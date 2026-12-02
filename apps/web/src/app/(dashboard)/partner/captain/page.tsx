import { redirect } from "next/navigation";

/** Old /partner/captain URL → the one role-based dashboard (D-1). */
export default function PartnerCaptainRedirect() {
  redirect("/dashboard");
}
