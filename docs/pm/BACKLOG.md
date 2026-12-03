# PM Backlog

สถานะ: `todo` · `doing` · `review` · `done` · เจ้าของ: `PM` · `website-dev` · `seatoo-app-dev` · `partner-app-dev` · `backoffice-dev`

> ตั้งแต่ Phase 6 (ปรับเป็น 4 product): ตั๋ว `client-dev` เดิม → Website (`website-dev`) หรือ SEATOO App (`seatoo-app-dev`) · `partner-dev` / `dashboard-dev` เดิม → Backoffice (`backoffice-dev`) · เกณฑ์เสร็จทุกตั๋ว = `npm run ci:<product>` เขียว

## Phase 0 — โครงสร้าง (done)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| P0-1 | Monorepo (`apps/web`, `packages/domain`, `packages/server`), 3 route groups, CLAUDE.md + agents | PM | done |

## Phase 0.5 — แก้ด่วน (ความเสี่ยงกฎหมาย)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| L-1 | เอา fallback TAT License ออก — แสดงเฉพาะเมื่อตั้ง `NEXT_PUBLIC_TAT_LICENSE` (ใบอนุญาตยังไม่ออก) | PM | done |
| L-2 | Terms + กล่องในหน้า checkout: Seamless Arrival Guarantee (in-kind, eligible flights) + Force Majeure (ลูกค้าจ่ายที่พักเอง) | PM | done |

## Phase 1 — Core (PM) — done (branch `feat/phase1-core`)
| # | งาน | สถานะ |
|---|---|---|
| C-1 | สินค้าเดียว 3,400฿ + commission 10% (`domain/concierge`) | done |
| C-2 | Cutoff `ปิดเช็กอินเรือ − 45 − 120 − 60` เป็น config (13:30 → 09:15) | done — engine เก่ายังใช้ 25+105 จนกว่าจะตัด |
| C-3 | Eligible flights + quota 4 คน/ไฟลท์ | done |
| C-4 | Guarantee case model + transitions + force majeure | done |
| C-5 | Omise บัตร (3DS) + PromptPay + webhook ตรวจกับ Omise จริง | done — ยังไม่ได้ทดสอบกับ Omise test key |
| C-6 | Delay log จาก cron (ข้อมูลสดเท่านั้น) | done — ยังไม่ได้ทดสอบกับ AeroDataBox key จริง |
| C-7 | `/api/v1` + session token (cookie + Bearer) | done |
| C-8 | WhatsApp Cloud API + LINE push adapters | done — ต้องสร้าง template ใน Meta + ตั้ง env |

## Phase 2 — ขนานกัน (หลัง Phase 1)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| W-1 | Home ใหม่ (สินค้าเดียว), `/for-resorts` + ฟอร์ม LOI, `/guarantee`, `/how-it-works` | website-dev | done — merged into `feat/phase2-web` |
| K-1 | `/r/[resort]` → flow สั้น: เลขไฟลท์ → eligible → ผู้โดยสาร → จ่าย (Omise.js) + หน้า `/booking/[code]` | client-dev | done — merged into `feat/phase2-web` |
| K-2 | Planner → Flight eligibility checker (`GET /api/v1/eligibility`) | client-dev | done — merged into `feat/phase2-web` |
| R-1 | Resort dashboard: Arrival Sync, ยอดคอม, คู่มือ Booking.com Allowlist | partner-dev | done — merged into `feat/phase2-web` |
| R-2 | Pier portal → SEATOO Host portal (เช็กอิน, manifest, แจ้งเหตุ) | partner-dev | done — merged into `feat/phase2-web` |
| R-3 | Admin → Ops console (Guarantee cases, quota, delay log) | partner-dev | done — merged into `feat/phase2-web` |

## จาก W-1 (รอ PM)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| P-1 | Header nav: How it works · Guarantee · For resorts · My trip (เอา /search, /destinations, /planner, /flights ออก) | PM | done — nav ใหม่ใน shared/shell |
| P-2 | Footer + root metadata ใน `layout.tsx` ให้ตรง v7.1 · เอาลิงก์ `/r/idyllic-concept` ออกจาก footer | PM | done — footer + metadata |
| P-3 | `POST /api/v1/partner-leads` (บันทึก lead, แจ้ง ops, กัน spam) → แล้วให้ website-dev ต่อฟอร์ม | PM | done (API) — website-dev ต่อฟอร์ม: W-2 |
| P-4 | ยืนยันว่า mailbox `partners@seatoo.co` มีจริง | เจ้าของ | todo |
| P-5 | Terms §2 ค่าธรรมเนียม (ค่าท่าเรือรวมแล้ว, ค่าอุทยานจ่ายหน้างาน ไทย 40 / ต่างชาติ 200) + ตัด §3 split charter | website-dev | done (ตรวจ 2026-12-03) — Terms §2: ค่าท่าเรือรวมแล้ว, อุทยานจ่ายหน้างาน ไทย 40 / ต่างชาติ 200 อ่านจาก `PRODUCT` ← `CONCIERGE` · ไม่มี §3 split charter แล้ว (Terms เหลือ 2 หัวข้อ) |
| P-6 | เปลี่ยนค่าใน `PRODUCT` (marketing.tsx) ให้ดึงจาก `@seatoo/domain/concierge` | website-dev | done — `PRODUCT` อ่านจาก `CONCIERGE` / `CUTOFF_CONFIG` / `OVERNIGHT_CAP_PER_ROOM` (+ P-23) |

## จาก K-1/K-2 และ R-1–R-3 (รอ PM)
| # | งาน | สถานะ |
|---|---|---|
| P-7 | Bug: `addDays` ใน `domain/engine.ts` ขาด 1 วันในเขตเวลาไทย → คำนวณแบบ UTC | done |
| P-8 | การจอง `pending_payment` กินโควตาตลอดไป → หมดอายุ 30 นาที / job ยกเลิก | done — hold 30 นาที, หมดแล้ว → cancelled (payment_timeout); จ่ายช้า: ยืนยันถ้ายังมีที่ ไม่งั้น flag refund |
| P-9 | Export type booking ฝั่งแขก (public) จาก `@seatoo/domain` · ใส่ last guaranteed boat ใน eligibility รายไฟลท์ | done — `PublicBooking`, `lastGuaranteedBoat` |
| P-10 | ค่าท่าเรือ: `CONCIERGE.included` vs Terms §2 ให้ตรงกัน (เกี่ยวกับ P-5) | done (ตรวจ 2026-12-03) — `CONCIERGE.included` (ค่าท่าเรือรวม) ตรงกับ Terms §2, หน้าแรก, how-it-works, FAQ, หน้าจอง, ตั๋ว · ยอดอุทยานคิดฝั่ง server (`quote.ts` ตามสัญชาติ) |
| P-11 | `GET /api/v1/ops/bookings?date=&status=` (แทนการอ่าน DB ตรงในหน้า admin) | done |
| P-12 | `POST /api/v1/ops/bookings/:code/check-in {point}` (idempotent) + `checkIn` บน booking | done |
| P-13 | `GET /api/v1/ops/manifest?date=&boat=` (+CSV) สำหรับกรมเจ้าท่า — ID เต็มเฉพาะ pier/admin | done (JSON + CSV, กัน formula injection) |
| P-14 | Privacy: `ops/guarantee-cases` ส่งเลขพาสปอร์ตเต็มให้ Host → ตัดเหลือเท่าที่จำเป็น | done — `server/redact.ts`: ID mask, ไม่มี email/chargeId, Host ไม่เห็นต้นทุน |
| P-15 | Nav: "Check my flight" → `/planner`, ค้นหาการจองด้วยรหัส · flight-watch ข้อความ "ตรงเวลา" ตอนไม่มีข้อมูลสด | done — nav ไป `/planner` แล้ว, ค้นการจองด้วยรหัสอยู่ใน `/account`, flight-watch เดิมถูกลบ (หน้าเช็กไฟลท์ใช้เวลาตามตาราง ไม่อ้างว่า "ตรงเวลา") |

## Phase 3 — Web: dashboard + รวมงาน (branch `feat/phase3-dashboard`)
โครงใหม่: `(website)` = การตลาด + จอง (website-dev) · `(dashboard)` = `/dashboard` ตาม role (dashboard-dev)

| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| D-1 | `/dashboard` หน้าเดียวตาม role: traveler (การจองของฉัน), resort, pier (Host: วันนี้ + เช็กอิน + เคส + manifest), driver, admin · redirect `/partner/*`, `/admin` → `/dashboard` | dashboard-dev | done — merged into `feat/phase3-dashboard` |
| D-2 | Host: รายการวันนี้จาก `ops/bookings`, ปุ่มเช็กอิน airport/pier/beach (retry-safe), ดาวน์โหลด manifest CSV | dashboard-dev | done — merged into `feat/phase3-dashboard` |
| D-3 | Admin: leads จาก `GET partner-leads`, booking ที่ `lateRefundRequired`, แทน `readDb()` ใน admin page ด้วย `ops/bookings` · flight-watch ข้อความตอนไม่มีข้อมูลสด (P-15) | dashboard-dev | done — merged into `feat/phase3-dashboard` |
| W-2 | ฟอร์ม `/for-resorts` → `POST /api/v1/partner-leads` (+ honeypot) · Terms §2/§3 (P-5, P-10) · `PRODUCT` → `@seatoo/domain` (P-6) · ลิงก์ `/trips` บนหน้าแรก → `/dashboard` · ใช้ `PublicBooking` ใน `concierge-api.ts` | website-dev | done — merged into `feat/phase3-dashboard` |
| A-1 | `docs/api/openapi.yaml` ครอบคลุม `/api/v1` ทั้งหมด | PM | done — 21 operations, redocly lint 0 errors |

## จากการเขียน OpenAPI (A-1) — PM
| # | งาน | สถานะ |
|---|---|---|
| S-1 | **OTP 123456 ใช้ได้ใน production ถ้าไม่มี SMS key** → จำกัดเฉพาะ non-production / `OTP_SANDBOX=1` + จำกัดส่ง 3/10 นาที, ใส่ผิด 5 ครั้ง | done |
| S-2 | `/me` ส่งเลขพาสปอร์ตเต็ม + ต้นทุน → `PublicBooking`, 401 `{error}` | done |
| S-3 | กด pay ซ้ำต่อ hold ได้ไม่จำกัด → ต่อเฉพาะเมื่อมี charge จริง, สูงสุด 60 นาทีจากตอนจอง | done |
| S-4 | Validation: pax NaN, วันที่ที่ไม่มีจริง, flightCode ไม่ใช่ string, newBoat/newBoatDate/extraCost, force majeure ไม่ atomic, extraCost เฉพาะ admin, resort arrivals ไม่ expire hold | done |
| **P-16** | **🔴 Blocker ก่อนเปิดจริง: DB เป็นไฟล์ JSON (`/tmp` บน Vercel) แยกต่อ instance → การจอง/session/OTP/rate-limit หายหรือไม่ตรงกันข้าม instance** → ย้ายไป Supabase Postgres (ตาราง bookings, sessions, guarantee_cases, delay_log, partner_leads, otp) | review — โค้ดเสร็จ (`DATABASE_URL` → Postgres, ทดสอบกับ PGlite) · Supabase project `SEATOO` (Singapore, `hjlgzuaareugemsjxznp`) สร้างแล้ว + ตาราง/RLS แล้ว · รอเจ้าของตั้ง `DATABASE_URL` + `SEATOO_ADMIN_PHONES` บน Vercel |
| P-17 | rate limit / OTP store ย้ายเข้า DB (ทำพร้อม P-16) · `x-forwarded-for` เชื่อได้บน Vercel เท่านั้น | done — ตาราง `seatoo.kv` |
| P-18 | `returnBoat` ไม่เคยถูกตั้ง → Host ยืนยันรอบเรือขากลับ 24 ชม. ก่อน (endpoint + WhatsApp `return_pickup_24h`) | done — แขกเลือกเอง (B-2, รวมตอนอยู่บนเกาะ) · `GET ops/returns` + Host ยืนยัน `POST ops/bookings/:code/return-boat` · cron 10:00 ส่ง WhatsApp วันก่อนกลับ · **ต้องสร้าง template `seatoo_return_pickup_24h` + `seatoo_return_boat_choose` ใน Meta** |

## จาก D-1–D-3 และ W-2 (รอ PM)
| # | งาน | สถานะ |
|---|---|---|
| P-19 | AuthModal ใน `shared/shell.tsx` หลังล็อกอิน → `/dashboard` (ตอนนี้ไป `/admin`, `/partner/<role>` แล้วพึ่ง redirect) | done — AuthModal พาไป `/login?next=` แล้ว `homeFor(role)` → partner/staff ไป `/dashboard` |
| P-20 | `POST /api/v1/ops/bookings/:code/refund` (Omise refund + ล้าง `lateRefundRequired`) | done — API + ปุ่มคืนเงินใน Backoffice (แท็บต้องคืนเงิน + แท็บการจอง) + แขกเห็น "คืนเงินแล้ว" · ยังไม่ได้ทดสอบกับ Omise test key จริง |
| P-21 | `PATCH /api/v1/partner-leads/:id {status}` (new → contacted → closed) | done — มีแล้วใน `partner-leads/[id]/route.ts` (new/contacted/closed/approved/rejected, approve สร้างบัญชี resort) |
| P-22 | ค้นหาการจองใน `ops/bookings` ด้วยรหัส/เบอร์ (support ของ admin) | done — server `?q=&from=&limit=` (รหัส/ชื่อ/ผู้โดยสาร/เบอร์ทุกรูปแบบ), หลังบ้านโหลด 30 วันล่าสุด + พิมพ์ ≥3 ตัวค้นทั้งหมด (สูงสุด 50), `lateRefunds` นับทุกการจอง |
| P-23 | `arrivalSyncMinutes` (15), `returnConfirmHours` (24) ย้ายเข้า `@seatoo/domain` | done — `ARRIVAL_SYNC_MINUTES` (15) ใน `@seatoo/domain/concierge`, ใช้ `RETURN_REMINDER_HOURS` (24) จาก P-18 |
| P-24 | `components/booking/trips-list.tsx` ยังพาไป `/trips` → ตัดพร้อม X-1 | done — ลบแล้วใน X-1a |

## Phase 4 — SEATOO Partner app (Flutter) — branch `feat/partner-app`
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| A-2 | `packages/seatoo_api`: Dart client + models จาก OpenAPI (เขียนมือ — เครื่องไม่มี Java สำหรับ generator) + 5 tests | PM | done |
| A-3 | `ops/guarantee-cases` ส่ง `next` (สถานะถัดไปที่ทำได้) ให้แอปไม่ต้องลอกกติกา | PM | done |
| M-1 | Partner app: OTP login (เก็บ token ใน Keychain), แท็บตาม role, Host วันนี้แยกตามรอบเรือ, เช็กอิน 3 จุด + คิวออฟไลน์, Manifest, เคส Guarantee (rebook / overnight / ปิด), รีสอร์ต: แขก + ค่าคอม | PM | done — ทดสอบบน iOS simulator |
| M-2 | Push notification (FCM) เมื่อมีเคส at_risk / แขกใกล้ถึง — ต้องมี Firebase project | partner-app-dev | todo — รอ Firebase |
| M-3 | Android build — ต้องติดตั้ง Android Studio / SDK | partner-app-dev | todo |
| M-4 | หน้าคนขับ (ต้องมี API งานรถ `driver/today`) | PM → partner-app-dev | todo |
| M-5 | ไอคอน/ชื่อบน store, signing, TestFlight | เจ้าของ + PM | todo |

## Phase 5 — SEATOO App สำหรับแขก (Flutter) — branch `feat/client-app`
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| A-4 | `seatoo_api` ฝั่งแขก: myTrips, booking, knownFlights, availability, quote, createBooking, pay, bookingPageUrl (+2 tests) · network catch เฉพาะ Exception ไม่กลืน bug | PM | done |
| G-1 | แอปแขก: หน้าแรก (ทริปของฉัน + ค้นหาด้วยรหัส + จำรหัสในเครื่อง), จองแบบ native (เช็กไฟลท์สด → ผู้เดินทาง → สร้างการจอง), จ่ายผ่านหน้าเว็บ, ตั๋ว QR, timeline จากการเช็กอินของ Host, สถานะ Guarantee, EN/TH | PM | done — ทดสอบบน iOS simulator ครบ flow |
| G-2 | ทั้ง 2 แอป: แตะนอกช่อง/ลากรายการเพื่อปิดคีย์บอร์ด (แป้นตัวเลขไม่มีปุ่ม Done) | PM | done |
| G-3 | QR ตั๋วแบบเซ็น (A-3) + Host สแกน QR ในแอป Partner | PM → partner-app-dev | todo |
| G-4 | Push (FCM) แจ้งไฟลท์ดีเลย์/เลื่อนรอบ — ต้องมี Firebase | client-app-dev | todo — รอ Firebase |
| G-5 | Universal link `seatoo.co/booking/<code>` เปิดในแอป + กลับเข้าแอปหลังจ่ายเงิน | client-app-dev | todo |

## Phase 3b — ตัดของเก่า — ตัดของเก่า (PM)
| # | งาน | สถานะ |
|---|---|---|
| X-1 | ลบ stays / experiences / destinations / search / split / captain / shop / brand portal + catalog ที่ไม่ใช้ | done — X-1a หน้าเว็บ; X-1b portal captain/shop/brand, แท็บเก่าใน admin (overview/dispatch/advisory/payouts) → แท็บ Bookings จาก `/api/v1/ops/bookings`, API เก่า 8 ตัว (smoke ตรวจ 404). เหลือโดยตั้งใจ: `/api/partner` + หน้าคนขับ (อ่าน trip เดิม), `/api/cron/flight-watch`, `/api/payments/webhook` (URL ใน Omise), `/brand` (แผนบอก keep) → X-2 |

## Phase 6 — ปรับเป็น PM + 4 product + CI เดียวกัน (`docs/PLAN-4-products.md`) — branch `feat/4-products`
| # | งาน | เจ้าของ | เสร็จเมื่อ | สถานะ |
|---|---|---|---|---|
| S-1 | ย้ายโฟลเดอร์: `(dashboard)`→`(backoffice)`, `components/dashboard`→`backoffice`, `apps/client_app`→`apps/seatoo_app`, เพิ่ม `(account)` + `components/account`; CLAUDE.md, agents 4 ตัว | PM | typecheck + build ผ่าน, URL เดิมไม่เปลี่ยน | done |
| S-2 | CI: `scripts/ci.sh` 6 ขั้น, `ci:*` scripts, `.github/workflows/{ci,product}.yml`, eslint (รวมกฎห้าม import ข้าม product) / prettier / vitest / Playwright, format ทั้ง repo, test ของ domain + accounts + API smoke | PM | `ci:platform` เขียวบนเครื่อง · workflow เขียวบน PR | done — `all-green` เขียวบน PR #7 |
| S-3 | Login เดียว: ลบ `/api/auth/*`, shell ใช้ `/api/v1`, `openAuth()` → `/login`, `LoginForm` (ไม่กรอก OTP ให้), `/api/v1/ops/staff`, `PATCH /api/v1/partner-leads/{id}` + OpenAPI | PM | smoke platform ผ่าน | done |
| S-4 | `packages/design-tokens`: `tokens.json` + `strings.json` → TS / CSS / Dart (`seatoo_tokens`), ใช้สีเว็บเป็นหลัก | PM | `--check` ผ่าน, test TS + Dart ผ่าน | done |
| W-3 | `/login` (ปรับจาก scaffold), `/register` (แขก), `/register/partner` (ฟอร์มรีสอร์ต → partner-leads), `/account` (ทริปของฉัน ย้ายจาก traveler-view), ใช้ token + strings, vitest + Playwright smoke | website-dev | `ci:website` เขียว | done — merged + คำชั่วคราวลบแล้ว (W-3b/B-1b/A-4b/P-25b) |
| B-1 | Backoffice เฉพาะ partner/ops: เอา view แขกออก (แขก → `/account`), หน้าอนุมัติ lead + สร้างบัญชี Host/คนขับ, สถานะใช้ token + strings, vitest + Playwright smoke | backoffice-dev | `ci:backoffice` เขียว | done — merged + คำชั่วคราวลบแล้ว (W-3b/B-1b/A-4b/P-25b) |
| A-4 | SEATOO App ใช้ `seatoo_tokens` (สี + คำ + error) แทนของในแอป, flow tests `test/flows/` (หาการจอง, จอง, ตั๋ว) | seatoo-app-dev | `ci:seatoo-app` เขียว | done — merged + คำชั่วคราวลบแล้ว (W-3b/B-1b/A-4b/P-25b) |
| P-25 | Partner App ใช้ `seatoo_tokens` แทน `SeatooColors` / label ในแอป, flow tests `test/flows/` (login, check-in + offline, เคส) | partner-app-dev | `ci:partner-app` เขียว | done — merged + คำชั่วคราวลบแล้ว (W-3b/B-1b/A-4b/P-25b) |
| S-6 | คำที่ยังขาด: `booking.in_progress` (หน้า `/trips` เก่า → X-1), ข้อความเตือนเมื่อบัญชีแขก login แอป Partner | PM | เพิ่มใน strings.json | done — `error.guest_account` (แอป Partner ใช้ `seaErrorText`), `booking.in_progress` ไม่ต้องแล้ว (`/trips` ถูกลบใน X-1) |
| S-7 | เบอร์โทรรูปแบบเดียว (`@seatoo/domain/phone`: 08… = +66 8…) ใช้ตอน login / หา user / `/api/v1/me` รวมการจองก่อน login ด้วยเบอร์เดียวกัน | PM | `ci:platform` เขียว | done |
| W-4 | เว็บใช้ได้ทุก flow: `/planner` → จองเลย → เลือกรีสอร์ต → `/r/[slug]?flight&date` เติมให้, หน้าแรกมีทางจอง, title ไม่ซ้ำ, ปุ่มย้อนกลับ, journal ชี้ `/planner`, smoke +4 | website-dev | `ci:website` เขียว | done |
| X-1a | ลบหน้าเว็บเก่า search / checkout / trips / flights / split / stays / experiences / destinations + component ที่ใช้เฉพาะหน้าเหล่านั้น + `shared/search-bar`; ลิงก์ที่ตายใน backoffice / SMS เก่าแก้แล้ว | website-dev + PM | `ci:website` + `ci:backoffice` เขียว | done |
| D-0 | Platform: `Img priority` (โหลดทันที), หัวข้อ `text-wrap: balance`, `.nobr` กันคำไทยแตก, token `ticket.qr_caption`, smoke เปิด `PAYMENTS_SANDBOX` | PM | `ci:platform` เขียว | done |
| D-1 | เว็บ: รูป hero ขึ้นบนมือถือ, คำไทยไม่ตัดกลางคำ (`keepWords`), QR บนตั๋ว, ช่องเวลาไม่ตัดคำ, การ์ดแขก/รีสอร์ตสมดุล, ปุ่ม hero มือถือ | website-dev | `ci:website` เขียว | done |
| D-2 | Backoffice: ไม่ล้นจอที่ 1280/375, เอา "(เดิม)" ออก, ปุ่ม disabled เป็นสีเทา | backoffice-dev | `ci:backoffice` เขียว | done |
| D-3 | Partner App: status bar สว่างบนพื้นกรมท่า, ซ่อน API URL นอก debug | partner-app-dev | `ci:partner-app` เขียว | done |
| D-4 | SEATOO App: Find กดไม่ได้เมื่อว่าง, SnackBar ไม่ค้างข้ามหน้า, ปุ่มใช้สีแบรนด์ | seatoo-app-dev | `ci:seatoo-app` เขียว | done |
| W-5 | หน้าเว็บกลับมาใช้หน้าตาแบบ v3: hero รูปเต็มจอ + แถบจอง (รีสอร์ต / เที่ยวบิน / วันที่ / ผู้เดินทาง → `/r/[slug]`), เส้นทาง 3 ช่วงเป็นการ์ดรูป, การ์ดรีสอร์ตพาร์ตเนอร์ 8 แห่ง, hero รูปบน how-it-works / guarantee / for-resorts / planner, smoke +4 | website-dev | `ci:website` เขียว | done |
| W-6 | `/r/[slug]` อ่าน `?pax=` จากแถบจองหน้าแรก (ตอนนี้ส่งไปแต่หน้าไม่ใช้) | website-dev | `ci:website` เขียว | done — แถบจองหน้าแรกส่ง `pax` จริง (เดิมตกหล่น), `/r` เริ่มที่จำนวนนั้น, ค่าผิด → 2, smoke +2 |
| S-8 | ส่งข้อมูลรีสอร์ตให้ client เฉพาะที่แสดงได้ (ตอนนี้ STAYS ทั้งชุดรวม `costPerNight` / `commissionRate` ถูก bundle ไปฝั่ง browser) | PM | `ci:platform` + `ci:website` เขียว | done — แยก `resorts`/`schedule`/`contact`/`clock` ออกจาก catalog, ต้นทุนย้ายไป `@seatoo/server/quote`, ESLint + `scripts/check-client-bundle.mjs` ตรวจหลัง build |
| C-1 | รูปจริงของแต่ละรีสอร์ต (ตอนนี้ใช้รูปซ้ำ 4 รูป บางรูปไม่ใช่หลีเป๊ะ) + รูปสนามบิน, คะแนนรีวิวจากแหล่งจริงหรือเอาออก | เจ้าของ + website-dev | รูปได้สิทธิ์ใช้ | todo |
| X-2 | หน้าคนขับใช้ `/api/v1/driver/runs` (รอบไปท่าเรือตามรอบเรือ + รอบกลับสนามบิน, ไม่มีเบอร์/ID/เงิน); ลบ `/api/partner`, trip model, engine/tides, supabase-sync, legacy types, cart provider; ลบ role captain/shop/brand (TS, OpenAPI, Dart) + user seed | PM + backoffice-dev | ทุก `ci:*` เขียว | done — เหลือ: ย้าย Omise webhook URL (X-3) |
| X-3 | เปลี่ยน webhook URL ใน Omise dashboard เป็น `/api/v1/payments/webhook` แล้วลบ alias `/api/payments/webhook` | เจ้าของ (Omise) + PM | ชำระเงินทดสอบผ่าน webhook ใหม่ | todo — รอเจ้าของ |
| B-2 | เลือกรอบเรือขากลับ (09:30 / 11:30 / 13:30 จากหลีเป๊ะ) ตอนจองหรือทีหลังในหน้าตั๋ว — `PUT /api/v1/bookings/{code}/return-boat` (เจ้าของหรือเบอร์ตรง), บอกว่าแต่ละรอบทันไฟลท์ไหน, หน้าคนขับเห็นรอบกลับ | PM + website-dev | ทุก `ci:*` เขียว | done |
| D-5 | Brand kit: ไฟล์โลโก้เดียว, ฟอนต์ไทย+อังกฤษชุดเดียว (รวมในแอป), type scale ใน tokens, route graphic | PM + ทุก product | ทุก `ci:*` เขียว | done — โลโก้เดียว `shared/brand-mark.ts` (+ `public/brand/*.svg`, favicon, `npm run brand`), ฟอนต์ OFL ในรีโป (TTF แอป / woff2 เว็บ, build ไม่ต้องใช้เน็ต), type scale ใน tokens (`typeScale` / `--st-text-*` / `SeaType`), `RouteGraphic`, หน้า `/brand` = brand kit (noindex), แอปทั้งสองใช้ฟอนต์แบรนด์ |
| S-5 | ตั้ง branch protection บน `main` ให้ `all-green` ต้องผ่าน | PM | ตั้งได้ (repo private บน GitHub Free อาจไม่รองรับ) | blocked — GitHub ตอบ 403: repo private บน GitHub Free ตั้ง branch protection ไม่ได้ (ต้อง GitHub Pro หรือเปิด public) · ระหว่างนี้: ห้าม merge ถ้า `all-green` ไม่เขียว |
| S-9 | Security headers ทุกหน้า: `X-Frame-Options: DENY` + CSP `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, ปิด `x-powered-by` (จากรีวิว production) | PM | `ci:platform` เขียว + header ขึ้นบน production | done — `next.config.ts` headers + `poweredByHeader:false`, smoke platform ตรวจ, robots/sitemap/next.config อยู่ใน `PLATFORM_TS` |
| W-7 | `robots.txt` (ไม่ให้ index `/dashboard`, `/account`, `/booking/`, `/api/`) + `sitemap.xml` (หน้าการตลาด/legal/journal/`/r/[slug]` ที่ index ได้) ใช้ `NEXT_PUBLIC_APP_URL`; `/booking/[code]` ที่ไม่มีจริงตอบ 404 | website-dev | `ci:website` เขียว | done — `components/website/seo.ts` (+7 vitest), `/booking/[code]` เรียก `getBooking` แล้ว `notFound()`, `/r/[slug]` ไม่อยู่ใน sitemap เพราะ noindex, smoke +2 |
| S-10 | เปลี่ยนจาก Omise เป็น **Stripe Checkout** (หน้าจ่ายของ Stripe, บัตร + PromptPay): `@seatoo/server/payments` (Checkout Session, อ่านสถานะจาก Stripe เสมอ, ตรวจลายเซ็น webhook, refund ด้วย PaymentIntent + idempotency key), `POST /bookings/{code}/pay` → `{ status, checkoutUrl }`, `/payments/return` + `/payments/webhook` สำหรับ Stripe, ลบ `/api/payments/webhook` (alias Omise), OpenAPI + `api-types` + Dart `PayResult`, strings คืนเงิน, env `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | PM | `ci:platform` เขียว | done — `createCheckout` / `retrieveCheckout` / `verifyWebhookSignature` / `refundCharge` (PaymentIntent + Idempotency-Key) + vitest, smoke: webhook ที่ไม่มีลายเซ็น → 400, alias เก่า → 404 · เจ้าของต้องใส่ `STRIPE_SECRET_KEY` + `STRIPE_WEBHOOK_SECRET` และเปิด PromptPay ใน Stripe |
| W-8 | หน้าจ่ายเงิน `/booking/[code]` ใช้ Stripe Checkout: ลบฟอร์มบัตร + Omise.js, ปุ่ม "จ่ายด้วยบัตร" / "PromptPay" → `pay` แล้วไปที่ `checkoutUrl`, กลับมาจาก Stripe แล้วโหลดสถานะใหม่ (sandbox เหมือนเดิม) | website-dev | `ci:website` เขียว | done — ปุ่มบัตร / PromptPay, `pay-outcome.ts` (+6 vitest, redirect เฉพาะ http(s)), smoke +2 |
| B-3 | คำว่า Omise ในหน้าคืนเงินของ admin → Stripe | backoffice-dev | `ci:backoffice` เขียว | done |
| A-5 | comment ใน `trip_screen.dart` (Omise.js → Stripe Checkout) | seatoo-app-dev | `ci:seatoo-app` เขียว | done |
| X-3 | ~~Omise webhook~~ — ยกเลิก: ใช้ Stripe แทน (S-10) | — | — | cancelled |


## Phase 7 — เปิดขายจริง + ตอบ pain point แขก (รีวิว 2026-12-04)
| # | งาน | เจ้าของ | เกณฑ์เสร็จ | สถานะ |
|---|---|---|---|---|
| N-1 | อีเมลยืนยันการจอง (TH+EN) ตอนจ่ายสำเร็จ: รหัส, เที่ยวบิน, เรือไป/กลับ, ยอด, ค่าอุทยาน, ลิงก์ตั๋ว + QR; ถ้าแขกไม่ได้กรอกอีเมล ใช้อีเมลจากหน้า Stripe | PM | `ci:platform` เขียว + เจ้าของตั้ง `RESEND_API_KEY` | done (โค้ด) — Resend ของ ORIONS: โดเมน `orions.agency` ยืนยันแล้ว (DNS ใน Namecheap), `RESEND_FROM` = `SEATOO <tickets@orions.agency>` ตั้งแล้ว · รอ `RESEND_API_KEY` |
| N-2 | เปิดช่องแจ้งเตือนจริง: WhatsApp template (Meta), SMS ThaiBulkSMS (แล้วลบ `OTP_SANDBOX`), `SEATOO_ADMIN_PHONES` | เจ้าของ + PM | แขกทดสอบได้ข้อความครบ 3 ช่อง | todo — รอ key |
| N-3 | แจ้งเตือนก่อนเดินทาง: D-1 (เวลานัด Host, ทะเล/อากาศ), วันเดินทาง (ไฟลท์ดีเลย์ → รอบเรือใหม่) | PM | cron + test | todo |
| G-6 | แขกยกเลิก / เลื่อนวันเองในหน้าตั๋ว ตามกติกาคืนเงิน (คืนผ่าน Stripe) | PM + website-dev | `ci:platform` + `ci:website` เขียว | todo — ต้องตกลงกติกาคืนเงินก่อน |
| G-7 | ราคาเด็ก / ทารก (ทารกไม่เสียค่าเรือ?) + กลุ่มเกิน 6 คน → ติดต่อทีม | เจ้าของ (ราคา) + PM | ราคาใน `domain/concierge` | todo — รอราคา |
| G-8 | เตือนมรสุม / ทะเลปิด (พ.ค.–ต.ค.) ตอนเลือกวัน + ในหน้าตั๋ว, ถ้าเรือไม่ออก → แผนสำรอง | PM + website-dev | `ci:website` เขียว | todo |
| W-9 | ความน่าเชื่อถือ: รูปจริง (C-1), รีวิวจริง, เบอร์ฉุกเฉิน/LINE บนตั๋ว, ชื่อบริษัท + ใบอนุญาต ททท. เมื่อได้ | website-dev | `ci:website` เขียว | todo |
| W-10 | เขียนบทความ journal ใหม่ทั้ง 8 เรื่อง: ยังพูดถึงสินค้าที่ตัดแล้ว (Hong Move / โค้ดส่วนลด / หารค่าเรือ / เช่าอุปกรณ์ / ฟรีไดฟ์) → เนื้อหาเรื่องการเดินทาง HDY → ปากบารา → หลีเป๊ะ จริง; ปุ่มท้ายบทความชี้ `/planner` แล้ว (W-4) และลบข้อมูล `embed` เก่าแล้ว | website-dev + เจ้าของ (ตรวจเนื้อหา) | `ci:website` เขียว | todo |
| W-11 | SEO: structured data (FAQPage, Article, Product/Offer 3,400฿), หน้าเครื่องมือ "เวลาเรือปากบารา–หลีเป๊ะวันนี้" + "ไฟลท์ไหนทันเรือ", หน้าเปรียบเทียบ (รถตู้จอย vs SEATOO), Google Business Profile | website-dev + เจ้าของ | `ci:website` เขียว + Rich Results Test ผ่าน | todo |
| G-9 | Add-on ระหว่างทาง: จ่ายค่าอุทยานล่วงหน้า, eSIM, ประกันเดินทาง, เหมาหางยาว — แนะนำทริปของรีสอร์ต (ไม่ขายทริปเอง) | เจ้าของ (เลือก) + PM | ตกลงรายการก่อน | todo — idea |
| S-11 | ก่อนเปิดขาย: ใส่ live key Stripe SEATOO, redeploy, เปิดหน้าจ่ายจริงเช็กชื่อ SEATOO, ต่อโดเมน seatoo.co + แก้ `NEXT_PUBLIC_APP_URL` | เจ้าของ + PM | จ่ายจริงได้บน seatoo.co | doing — live key + webhook ใส่แล้ว, หน้าจ่ายจริงขึ้นชื่อ SEATOO, ลบการจองทดสอบแล้ว, ไม่หมุนรหัส DB (เจ้าของเลือก) · เหลือ: โดเมน seatoo.co |
| S-12 | ลบ webhook ทดสอบในบัญชี ØRIONS แล้ว; บัญชี SEATOO แยก (`acct_1UiXXi…`) ใช้นิติบุคคล ORIONS เดียวกัน | PM | — | done |
