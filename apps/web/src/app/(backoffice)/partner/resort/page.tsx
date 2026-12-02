import { redirect } from "next/navigation";

/** Old resort portal URL → /dashboard (D-1). Keeps an admin's `?resort=<slug>` pick. */
export default async function PartnerResortRedirect({ searchParams }: { searchParams: Promise<{ resort?: string }> }) {
  const { resort } = await searchParams;
  redirect(resort ? `/dashboard?view=resort&resort=${encodeURIComponent(resort)}` : "/dashboard");
}
