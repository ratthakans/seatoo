import { redirect } from "next/navigation";

/** Old /partner/shop URL → the one role-based dashboard (D-1). */
export default function PartnerShopRedirect() {
  redirect("/dashboard");
}
