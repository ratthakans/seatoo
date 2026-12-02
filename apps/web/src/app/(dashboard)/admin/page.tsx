import { redirect } from "next/navigation";

/** Old ops console URL → the one role-based dashboard (D-1). */
export default function AdminRedirect() {
  redirect("/dashboard");
}
