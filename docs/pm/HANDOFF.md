# SEATOO — บันทึกส่งต่องาน

อัปเดตวันที่ 7 ธันวาคม 2026 (เวลาไทย) บน `main` หลังดำเนินการ **SEATOO v10.1 — Sea & Island Super-Marketplace** ครบทั้ง **4 เฟส** ครอบคลุมทั้ง 4 Product (Website · Backoffice · SEATOO App · Partner App) + Brand Unification (`SEATOO` uppercase + Manta-Ray `BrandMark` & iOS/Android App Icons) · ใช้ `git status --short --branch` และ `git log -8 --oneline` เช็กฐานก่อนเริ่มตั๋วใหม่

| คอมมิต | สิ่งที่มีในโค้ด |
| --- | --- |
| `fe31c33` · Brand Wordmark | รวม wordmark เป็นตัวพิมพ์ใหญ่ **`SEATOO`** ตรงกันทั้ง 4 product |
| `d136e67` · Official App Icons | ฝังสัญลักษณ์กระเบนราหู `BrandMark` + generate ไอคอน iOS (15 ขนาด) และ Android (5 ขนาด) ครบทั้ง SEATOO App (Navy) และ Partner App (Ivory) |
| `e3916a6` · Island-First | เลือกเกาะก่อนเลือกที่พัก/แพ็กเกจ พร้อมตัวกรองหาดและ Waitlist จริงทั้งบนเว็บและ SEATOO App |
| `6ecad5b` · **v10.1 Phase 1** | Unified Marketplace Catalog (`packages/domain/src/marketplace.ts`, `/api/v1/catalog`, `/api/v1/catalog/[slug]`, Dart SDK), Storefront 3 หมวด + หน้า PDP + **Auto Per-Person Math** + **Contextual White-Label** บน `/r/[resort]` |
| `0e46f72` · **v10.1 Phase 2** | **Transfer Search Widget** (`/transfers`), **Sea-Aware Date Picker**, **Unified Trip Cart** (`/cart` + Floating Pill + Smart 5-Day Park-Fee Dedup + Time-Conflict Guard + Bundle Discount 5%–8%), `/api/v1/orders` และ **Color-Coded Offline QR Wallet** (`/order/[code]` + Tomorrow's Briefing + Weather Promise Reschedule) ทั้งเว็บและ SEATOO App |
| `f644c08` · **v10.1 Phase 3** | **Partner App QR Voucher Scanner** (`vouchers_screen.dart`), **LINE Captain Magic Link** (`/operator/run/[token]`), **30-Min Request SLA Auto-Escalation**, และ **Backoffice Marketplace Payouts Ledger** (Gross / Stripe / Operator Net / WHT 3% / SEATOO Margin / Escrow T+1 / Manifest CSV) + Catalog Governance |
| `18728de` · **v10.1 Phase 4** | **Multi-Currency Display** (`THB / USD / EUR / SGD / AUD`) ทั้งเว็บและ SEATOO App, **Apple Pay / Google Pay Express**, **SEATOO Points Loyalty** (สะสม 10 pts/฿100 + แลกลดสูงสุด 10%), **Verified Post-Trip Reviews** (+100 pts), **RFC 5545 iCal Room Sync** (`/api/v1/ical/[resort]`) และ **Wave 2 Waitlist Insights** ใน Backoffice |

## จุดเริ่มตามผลิตภัณฑ์

| ผลิตภัณฑ์ | จุดเริ่มในโค้ด | CI |
| --- | --- | --- |
| Website + Login/Register | [`marketplace-explorer.tsx`](../../apps/web/src/components/website/marketplace-explorer.tsx) · [`/explore`](<../../apps/web/src/app/(website)/explore/page.tsx>) · [`/transfers`](<../../apps/web/src/app/(website)/transfers/page.tsx>) · [`/item/[slug]`](<../../apps/web/src/app/(website)/item/[slug]/page.tsx>) · [`/cart`](<../../apps/web/src/app/(website)/cart/page.tsx>) · [`/order/[code]`](<../../apps/web/src/app/(website)/order/[code]/page.tsx>) · [`/operator/run/[token]`](<../../apps/web/src/app/(website)/operator/run/[token]/page.tsx>) · `/book` · `/r/[resort]` · `/account` | `ci:website` |
| SEATOO App | [`home_screen.dart`](../../apps/seatoo_app/lib/screens/home_screen.dart) (Island-First + Live Catalog + Multi-Currency + Floating Cart Pill) · [`item_detail_screen.dart`](../../apps/seatoo_app/lib/screens/item_detail_screen.dart) · [`cart_screen.dart`](../../apps/seatoo_app/lib/screens/cart_screen.dart) · [`order_wallet_screen.dart`](../../apps/seatoo_app/lib/screens/order_wallet_screen.dart) · [`book_screen.dart`](../../apps/seatoo_app/lib/screens/book_screen.dart) · [`trip_screen.dart`](../../apps/seatoo_app/lib/screens/trip_screen.dart) | `ci:seatoo-app` |
| Partner App | [`login_screen.dart`](../../apps/partner_app/lib/screens/login_screen.dart) · [`home_screen.dart`](../../apps/partner_app/lib/screens/home_screen.dart) · [`vouchers_screen.dart`](../../apps/partner_app/lib/screens/vouchers_screen.dart) (QR Redeem) · `host_today_screen.dart` · `returns_screen.dart` · `driver_screen.dart` · `resort_screen.dart` · `cases_screen.dart` | `ci:partner-app` |
| Backoffice | [`admin-console.tsx`](../../apps/web/src/components/backoffice/admin-console.tsx) · [`views/marketplace-ops-panel.tsx`](../../apps/web/src/components/backoffice/views/marketplace-ops-panel.tsx) (Payouts Ledger, SLA Alerts, Wave 2 Waitlist Insights, Catalog & iCal) · `views/auto-ops-panels.tsx` · `views/host-view.tsx` · `views/resort-view.tsx` · `views/driver-view.tsx` | `ci:backoffice` |
| Platform | `packages/domain/src/{marketplace,orders,settlement,currency,loyalty}.ts` · `packages/server/src/{orders,reviews,auto-ops,bookings,db}.ts` · API ใน `apps/web/src/app/api/v1/` · [OpenAPI](../api/openapi.yaml) · [`packages/seatoo_api`](../../packages/seatoo_api) · [`packages/design-tokens`](../../packages/design-tokens) | `ci:platform` |

## ผลตรวจล่าสุด (All Green)

- **Format, Typecheck, ESLint, Contract & Build:** ผ่านทั้งหมด (`npm run format`, `npm run typecheck`, `scripts/ci.sh platform contract`, `lint` ทุก product, `next build` 50 routes)
- **Unit & Integration Tests:** Vitest **261/261 ผ่าน** (48/48 files รวม Postgres RLS ตาราง `orders` + `reviews`)
- **Packages & Flutter:**
  - `packages/seatoo_api`: `dart analyze --fatal-infos` 0 issues · `dart test` **12/12 ผ่าน**
  - `apps/seatoo_app`: `flutter analyze` 0 issues · `flutter test` **21/21 ผ่าน**
  - `apps/partner_app`: `flutter analyze` 0 issues · `flutter test` **15/15 ผ่าน** (รวม QR Voucher Redemption)
- **Web E2E (Playwright):** ผ่านครบทั้ง `website` (รวม `marketplace-v10.spec.ts`), `backoffice` และ `platform`
- **Production Readiness:** ขั้นตอนตั้งค่า Vercel Env, Supabase Postgres, Stripe Live (+ Apple/Google Pay domain), Meta WhatsApp, LINE OA และ Build iOS/Android Release อยู่ใน [Go-Live Checklist](../GO-LIVE-v8.0.md)
