import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/partner/partner-shell";
import { PierPortal } from "@/components/partner/portals/pier-portal";

export const dynamic = "force-dynamic";

export default async function PierPortalPage() {
  const user = await getUser();

  return (
    <PartnerShell user={user} portalTitle="SEATOO Host" portalSubtitle="Hat Yai airport · Pak Bara pier" accentClass="bg-brand-900">
      <PierPortal user={user} />
    </PartnerShell>
  );
}
