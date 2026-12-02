import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Bus,
  LayoutDashboard,
  Package,
  QrCode,
  Ship,
  Shirt,
} from "lucide-react";
import { getT, getUser } from "@/lib/session";
import { PartnerShell, ROLE_HOME } from "@/components/dashboard/partner-shell";
import { Card } from "@/components/shared/ui";

export const dynamic = "force-dynamic";

export default async function PartnerHubPage() {
  const [user, { t }] = await Promise.all([getUser(), getT()]);

  // Auto-route dedicated partner roles directly into their own workspace
  if (user && user.role !== "traveler" && user.role !== "admin") {
    redirect(ROLE_HOME[user.role]);
  }

  const portals = [
    {
      href: "/partner/driver",
      icon: Bus,
      title: t("คนขับรถรับส่งสนามบิน", "Transfer & Van Drivers"),
      desc: t("คิวรับสนามบินหาดใหญ่ (HDY) ซิงค์เวลาไฟล์ท แจ้งเตือนดีเลย์ สแกน QR และสรุปค่าเที่ยวรายวัน", "Hat Yai Airport pickup board, flight delay alerts, QR scan and daily trip payouts."),
      account: "081-990-2145",
    },
    {
      href: "/partner/pier",
      icon: QrCode,
      title: t("เจ้าหน้าที่ท่าเรือปากบารา", "Pak Bara Pier Fast-Track Desk"),
      desc: t("รายชื่อผู้โดยสารแยกรอบสปีดโบ๊ท 09:30–15:30 สแกน 1-QR ขึ้นเรือและเช็กสถานะค่าธรรมเนียม", "Speedboat manifests by sailing time, 1-QR fast-track check-in and pre-cleared fees."),
      account: "074-882-1900",
    },
    {
      href: "/partner/captain",
      icon: Ship,
      title: t("กัปตันเรือหางยาว & เรือยอร์ช", "Boat Captains & Charters"),
      desc: t("คิวรับ-ส่งหน้าหาดและทริปเหมาลำ รายงานสภาพทะเล 07:30 น. ลิงก์จองส่วนตัว TikTok/IG และรายได้", "Beachfront drops, private charters, morning sea reports, TikTok/IG referral link and payouts."),
      account: "087-331-5520",
    },
    {
      href: "/partner/shop",
      icon: Package,
      title: t("ร้านดำน้ำ & เช่าอุปกรณ์", "Dive Shops & Gear Rentals"),
      desc: t("คิวจัดเตรียมและซีลถุงฆ่าเชื้ออุปกรณ์ตามรอบเรือ เปิด/ปิดสต็อก และสรุปส่วนแบ่งค่าเช่า 50%", "Daily sanitisation & packing queue by boat time, stock toggles and 50% rental payouts."),
      account: "074-750-8880",
    },
    {
      href: "/partner/resort",
      icon: Building2,
      title: t("รีสอร์ทหน้าหาด", "Beachfront Resorts"),
      desc: t("ตารางเวลาแขกถึงหน้าหาด ลิงก์จองรถ-เรือสำหรับแขกจองตรง (/r/[resort]) และค่าคอมมิชชัน 8%", "Live guest beach arrival schedule, guest transfer link and 8% commission tracking."),
      account: "074-750-3990",
    },
    {
      href: "/partner/brand",
      icon: Shirt,
      title: t("แบรนด์แฟชั่น & อุปกรณ์ Try-on", "Lifestyle Try-On Brands"),
      desc: t("ติดตามยอดลองสินค้าตามรีสอร์ท อัตราซื้อจริง และคิวจัดส่งสินค้ากลับบ้านแบบ Zero-Stock", "Resort try-on placements, conversion tracking and home-delivery fulfillment queue."),
      account: "082-333-4444",
    },
    {
      href: "/admin",
      icon: LayoutDashboard,
      title: "Seatoo Operations HQ",
      desc: t("ศูนย์ควบคุมกลาง: ภาพรวม GMV & กำไร, จัดการการจอง, จ่ายงานข้ามเจ้า, ประกาศสภาพทะเล และอนุมัติโอนเงิน", "Central control tower: GMV, bookings, cross-partner dispatch, advisories and payouts."),
      account: "080-000-0000",
    },
  ];

  return (
    <PartnerShell
      user={user}
      portalTitle="Seatoo Partner Hub"
      portalSubtitle={t("เลือกพอร์ทัลตามประเภทผู้ให้บริการ", "Dedicated workspaces by provider type")}
    >
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {t("ศูนย์พอร์ทัลพาร์ทเนอร์ Seatoo", "Seatoo Partner Workspaces")}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {t(
              "แต่ละผู้ให้บริการมีระบบหลังบ้านแยกเฉพาะหน้าที่ของตัวเอง เข้าสู่ระบบด้วยเบอร์โทรศัพท์ของแต่ละเจ้า (OTP: 123456)",
              "Each partner type gets its own focused workspace. Sign in with the corresponding partner account (OTP: 123456)."
            )}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {portals.map((p) => {
            const Icon = p.icon;
            return (
              <Link key={p.href} href={p.href} className="group block">
                <Card className="flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:border-brand-400 hover:shadow-pop">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-800 transition group-hover:bg-brand-800 group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs text-slate-400">{p.account}</span>
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-slate-900 group-hover:text-brand-800">
                    {p.title}
                  </h2>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-500">{p.desc}</p>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                    {t("เข้าสู่พอร์ทัล", "Open workspace")}
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </PartnerShell>
  );
}
