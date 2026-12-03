import { redirect } from "next/navigation";
import { getT, getUser } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { AuthLayout, TextLink } from "@/components/account/auth-layout";
import { AuthSwitch, LoginForm } from "@/components/account/login-form";
import { afterSignIn, safeNext } from "@/components/account/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Create an account", robots: { index: false } };

/** W-3: guest sign-up. Same /api/v1/auth flow as /login — the first sign-in with a new phone creates the account. */
export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: rawNext } = await searchParams;
  const next = safeNext(rawNext);
  const user = await getUser();
  if (user) redirect(afterSignIn(next, user.role));

  const { t, lang } = await getT();
  return (
    <SiteShell minimal>
      <AuthLayout
        lang={lang}
        kicker={t("สมัครสมาชิก", "Create an account")}
        title={t("สมัครด้วยเบอร์โทรศัพท์", "Sign up with your phone")}
        lead={t(
          "กรอกชื่อและเบอร์มือถือ เราจะส่งรหัส 6 หลักทาง SMS เมื่อยืนยันรหัสแล้ว ระบบจะสร้างบัญชีให้ทันที ไม่ต้องตั้งรหัสผ่าน",
          "Enter your name and mobile number. We'll text you a 6-digit code — once you confirm it, your account is created. No password needed.",
        )}
        aside={{
          title: t("บัญชีเดียว ใช้ได้ทั้งเว็บและแอป SEATOO", "One account for the website and the SEATOO App"),
          points: [
            t("ดูทริปทั้งหมดที่จองด้วยเบอร์นี้", "See every trip booked with this number"),
            t("ตั๋ว QR และสถานะการเดินทางแบบเรียลไทม์", "QR ticket and live journey status"),
            t("ใช้เบอร์เดียวกันเข้าสู่ระบบในแอป SEATOO", "Sign in to the SEATOO App with the same number"),
          ],
        }}
      >
        <div className="space-y-6">
          <LoginForm mode="register" next={next} />
          <p className="text-xs leading-relaxed text-[var(--st-muted)]">
            {t(
              "เมื่อสร้างบัญชี คุณยอมรับให้ SEATOO เก็บชื่อและเบอร์โทรศัพท์เพื่อใช้เข้าสู่ระบบและติดต่อเรื่องการเดินทาง ตาม",
              "By creating an account you agree that SEATOO stores your name and phone number to sign you in and contact you about your trips, as described in our",
            )}{" "}
            <TextLink href="/privacy">{t("นโยบายความเป็นส่วนตัว (PDPA)", "Privacy policy (PDPA)")}</TextLink>
          </p>
          <AuthSwitch mode="register" next={next} />
          <p className="border-t border-[var(--st-hairline)] pt-4 text-center text-xs text-[var(--st-muted)]">
            {t("สมัครในนามรีสอร์ต?", "Signing up for a resort?")}{" "}
            <TextLink href="/register/partner">{t("สมัครเป็นพาร์ทเนอร์", "Apply to partner with us")}</TextLink>
          </p>
        </div>
      </AuthLayout>
    </SiteShell>
  );
}
