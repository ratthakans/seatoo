import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { LoginForm } from "@/components/account/login-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign in" };

/** Scaffold from PM (S-3). Owned by website-dev — W-3 turns this into the full /login + /register. */
export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { t } = await getT();
  const { next } = await searchParams;
  return (
    <SiteShell minimal>
      <div className="mx-auto max-w-sm px-4 py-12">
        <h1 className="mb-6 text-2xl font-bold text-brand-900">{t("เข้าสู่ระบบ SEATOO", "Sign in to SEATOO")}</h1>
        <LoginForm next={next} />
      </div>
    </SiteShell>
  );
}
