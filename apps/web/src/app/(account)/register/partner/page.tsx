import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { AuthLayout, TextLink } from "@/components/account/auth-layout";
import { ResortInterestForm } from "@/components/website/resort-interest-form";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Become a partner",
  description: "Apply for a SEATOO partner account for your Koh Lipe resort.",
};

/**
 * W-3: resort application → POST /api/v1/partner-leads (same form as /for-resorts).
 * Ops review it in the Backoffice and create the resort login (PATCH /api/v1/partner-leads/{id}).
 * Hosts and drivers don't apply here — ops create their accounts.
 */
export default async function RegisterPartnerPage() {
  const { t, lang } = await getT();
  return (
    <SiteShell minimal>
      <AuthLayout
        lang={lang}
        wide
        kicker={t("สมัครเป็นพาร์ทเนอร์", "Partner sign-up")}
        title={t("สมัครบัญชีรีสอร์ต", "Apply for a resort account")}
        lead={
          <>
            <p>
              {t(
                "กรอกข้อมูลรีสอร์ตของคุณ ทีม SEATOO จะตรวจสอบและติดต่อกลับ เมื่ออนุมัติแล้วเราจะสร้างบัญชีให้ และคุณเข้าสู่ระบบด้วยเบอร์โทรศัพท์ที่แจ้งไว้",
                "Tell us about your resort. The SEATOO team reviews every application and gets back to you. Once approved, we create your account and you sign in with the phone number you gave us.",
              )}
            </p>
            <p className="mt-2">
              {t("มีบัญชีแล้ว?", "Already approved?")} <TextLink href="/login">{t("เข้าสู่ระบบ", "Sign in")}</TextLink>
            </p>
          </>
        }
        aside={{
          title: t("ขั้นตอนสมัคร", "How it works"),
          points: [
            t("1. ส่งข้อมูลรีสอร์ตผ่านฟอร์มนี้", "1. Send your resort's details with this form"),
            t("2. ทีม SEATOO ตรวจสอบและติดต่อกลับ", "2. The SEATOO team reviews and contacts you"),
            t("3. เมื่ออนุมัติ เราสร้างบัญชีให้ แล้วเข้าสู่ระบบด้วยเบอร์โทรศัพท์", "3. Once approved, we create your login — sign in with your phone"),
          ],
        }}
      >
        <div className="space-y-6">
          <ResortInterestForm
            doneNote={t(
              "เมื่ออนุมัติแล้ว เราจะสร้างบัญชีรีสอร์ตให้ และแจ้งให้คุณเข้าสู่ระบบด้วยเบอร์โทรศัพท์",
              "Once approved, we'll create your resort login and let you know — you'll sign in with your phone number.",
            )}
          />
          <div className="rounded-2xl bg-[var(--st-sea-light)] p-4 text-sm leading-relaxed text-[var(--st-navy)]">
            <p className="font-semibold">{t("SEATOO Host และคนขับ", "SEATOO Hosts and drivers")}</p>
            <p className="mt-1">
              {t(
                "ไม่ต้องสมัครที่นี่ ทีมปฏิบัติการของ SEATOO จะสร้างบัญชีให้ แล้วคุณเข้าสู่ระบบในแอป SEATOO Partner ด้วยเบอร์โทรศัพท์ของคุณ",
                "You don't need to apply here — SEATOO operations creates your account, then you sign in to the SEATOO Partner app with your phone number.",
              )}
            </p>
          </div>
        </div>
      </AuthLayout>
    </SiteShell>
  );
}
