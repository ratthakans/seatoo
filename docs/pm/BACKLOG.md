# PM Backlog

สถานะ: `todo` · `doing` · `review` · `done` · เจ้าของ: `PM` · `website-dev` · `client-dev` · `partner-dev`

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
| P-1 | Header nav: How it works · Guarantee · For resorts · My trip (เอา /search, /destinations, /planner, /flights ออก) | PM | todo |
| P-2 | Footer + root metadata ใน `layout.tsx` ให้ตรง v7.1 · เอาลิงก์ `/r/idyllic-concept` ออกจาก footer | PM | todo |
| P-3 | `POST /api/v1/partner-leads` (บันทึก lead, แจ้ง ops, กัน spam) → แล้วให้ website-dev ต่อฟอร์ม | PM | todo |
| P-4 | ยืนยันว่า mailbox `partners@seatoo.co` มีจริง | เจ้าของ | todo |
| P-5 | Terms §2 ค่าธรรมเนียม (ค่าท่าเรือรวมแล้ว, ค่าอุทยานจ่ายหน้างาน ไทย 40 / ต่างชาติ 200) + ตัด §3 split charter | website-dev | todo |
| P-6 | เปลี่ยนค่าใน `PRODUCT` (marketing.tsx) ให้ดึงจาก `@seatoo/domain/concierge` | website-dev | todo — หลัง merge Phase 1 |

## จาก K-1/K-2 และ R-1–R-3 (รอ PM)
| # | งาน | สถานะ |
|---|---|---|
| P-7 | Bug: `addDays` ใน `domain/engine.ts` ขาด 1 วันในเขตเวลาไทย → คำนวณแบบ UTC | done |
| P-8 | การจอง `pending_payment` กินโควตาตลอดไป → หมดอายุ 30 นาที / job ยกเลิก | done — hold 30 นาที, หมดแล้ว → cancelled (payment_timeout); จ่ายช้า: ยืนยันถ้ายังมีที่ ไม่งั้น flag refund |
| P-9 | Export type booking ฝั่งแขก (public) จาก `@seatoo/domain` · ใส่ last guaranteed boat ใน eligibility รายไฟลท์ | todo |
| P-10 | ค่าท่าเรือ: `CONCIERGE.included` vs Terms §2 ให้ตรงกัน (เกี่ยวกับ P-5) | todo |
| P-11 | `GET /api/v1/ops/bookings?date=&status=` (แทนการอ่าน DB ตรงในหน้า admin) | todo |
| P-12 | `POST /api/v1/ops/bookings/:code/check-in {point}` (idempotent) + `checkIn` บน booking | todo |
| P-13 | `GET /api/v1/ops/manifest?date=&boat=` (+CSV) สำหรับกรมเจ้าท่า — ID เต็มเฉพาะ pier/admin | todo |
| P-14 | Privacy: `ops/guarantee-cases` ส่งเลขพาสปอร์ตเต็มให้ Host → ตัดเหลือเท่าที่จำเป็น | done — `server/redact.ts`: ID mask, ไม่มี email/chargeId, Host ไม่เห็นต้นทุน |
| P-15 | Nav: "Check my flight" → `/planner`, ค้นหาการจองด้วยรหัส · flight-watch ข้อความ "ตรงเวลา" ตอนไม่มีข้อมูลสด | todo |

## Phase 3 — ตัดของเก่า (PM)
| # | งาน | สถานะ |
|---|---|---|
| X-1 | ลบ stays / experiences / destinations / search / split / captain / shop / brand portal + catalog ที่ไม่ใช้ | todo |
