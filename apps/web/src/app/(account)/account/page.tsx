import { redirect } from "next/navigation";
import { getUser } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { AccountTrips } from "@/components/account/account-trips";

export const dynamic = "force-dynamic";
export const metadata = { title: "My trips", robots: { index: false } };

/** W-3: guest "My trips" (moved here from /dashboard). Data comes from GET /api/v1/me. */
export default async function AccountPage() {
  const user = await getUser();
  if (!user) redirect("/login?next=%2Faccount");
  return (
    <SiteShell>
      <div className="bg-[var(--st-sand)]">
        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
          <AccountTrips />
        </div>
      </div>
    </SiteShell>
  );
}
