import { redirect } from "next/navigation";
import { getT, getUser } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { AuthLayout, TextLink } from "@/components/account/auth-layout";
import { AuthSwitch, LoginForm } from "@/components/account/login-form";
import { afterSignIn, safeNext } from "@/components/account/navigation";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in", robots: { index: false } };

/** W-3: one sign-in page for guests, resorts, Hosts, drivers and ops (phone + SMS code via /api/v1/auth). */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next: rawNext } = await searchParams;
  const next = safeNext(rawNext);
  const user = await getUser();
  if (user) redirect(afterSignIn(next, user.role));

  const { t, lang } = await getT();
  return (
    <SiteShell minimal>
      <AuthLayout
        lang={lang}
        kicker={t("เข้าสู่ระบบ", "Sign in")}
        title={t("ยินดีต้อนรับกลับมา", "Welcome back")}
        lead={t(
          "ใช้เบอร์โทรศัพท์ที่ใช้จอง เราจะส่งรหัสยืนยันทาง SMS ไม่ต้องจำรหัสผ่าน",
          "Use the phone number you booked with. We'll text you a code — no password to remember.",
        )}
        aside={{
          title: t("ดูตั๋วและสถานะการเดินทางได้ในที่เดียว", "Your tickets and journey status in one place"),
          points: [
            t("ตั๋ว QR สำหรับรถ เรือ และ Host", "QR ticket for the van, boat and Host"),
            t("สถานะ Seamless Arrival Guarantee", "Seamless Arrival Guarantee status"),
            t("รีสอร์ต, Host และคนขับใช้หน้านี้เข้าสู่ระบบเช่นกัน", "Resorts, Hosts and drivers sign in here too"),
          ],
        }}
      >
        <div className="space-y-6">
          <LoginForm next={next} />
          <AuthSwitch mode="login" next={next} />
          <p className="border-t border-[var(--st-hairline)] pt-4 text-center text-xs text-[var(--st-muted)]">
            {t("เป็นรีสอร์ตที่สนใจร่วมงาน?", "Are you a resort?")}{" "}
            <TextLink href="/register/partner">{t("สมัครเป็นพาร์ทเนอร์", "Apply to partner with us")}</TextLink>
          </p>
        </div>
      </AuthLayout>
    </SiteShell>
  );
}
