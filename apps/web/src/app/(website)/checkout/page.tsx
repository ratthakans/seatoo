import { getT, getUser } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { CheckoutFlow } from "@/components/booking/checkout-flow";

export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const [{ t }, user] = await Promise.all([getT(), getUser()]);
  return (
    <SiteShell minimal>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="mb-6 text-2xl font-bold text-slate-900">{t("ยืนยันการจอง", "Checkout")}</h1>
        <CheckoutFlow initialUser={user} />
      </div>
    </SiteShell>
  );
}
