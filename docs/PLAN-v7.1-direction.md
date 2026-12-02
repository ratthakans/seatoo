# SEATOO — แผนปรับ Codebase ตาม Direction v7.1

> Direction ใหม่: จาก "travel marketplace" (ที่พัก / ทริป / เช่าอุปกรณ์ / journal / split bill)
> → **สินค้าเดียว**: Airport-to-Resort Concierge HDY → ปากบารา → หลีเป๊ะ ราคา 3,400฿ ไป–กลับ
> ขายผ่านรีสอร์ตบูติก (B2B2C) + Seamless Arrival Guarantee + WhatsApp / Arrival Sync

---

## 1. โครงสร้างใหม่: monorepo + เว็บแอปเดียว 3 route group (✅ Phase 0 เสร็จแล้ว)

```
seatoo/
├─ CLAUDE.md                     ← กติกาของ PM + ownership map
├─ .claude/agents/{website,client,partner}-dev.md
├─ docs/pm/{BACKLOG,CONTRACTS}.md
├─ apps/
│  ├─ web/                       ← Next.js แอปเดียว · Vercel 1 โปรเจกต์
│  │  └─ src/app/
│  │     ├─ (website)/           ← website-dev
│  │     ├─ (client)/            ← client-dev
│  │     ├─ (partner)/           ← partner-dev
│  │     └─ api/                 ← PM (API กลางของเว็บ + SEATOO App)
│  └─ mobile/                    ← (อนาคต) SEATOO App — Expo
└─ packages/
   ├─ domain/                    ← TS ล้วน ใช้ร่วมเว็บ + แอป (PM)
   └─ server/                    ← server-only: db, payments, notify (PM)
```

ทำไมแบบนี้: ตอนนี้ deploy/ops เบาเท่าแอปเดียว แต่วันที่ทำ SEATOO App แค่เพิ่ม `apps/mobile`
ที่ใช้ `packages/domain` ตัวเดียวกัน · ถ้าวันหนึ่ง partner ต้องแยกเป็นแอป ก็ย้าย `(partner)` ออกเป็น `apps/partner` ได้

### PM ทำงานยังไง
- PM = session หลักที่ root ของ repo (อ่าน `CLAUDE.md`) — รับคำสั่งจากคุณ
- PM แตกคำสั่งเป็นตั๋วใน `docs/pm/BACKLOG.md` แยกตามโฟลเดอร์ แล้วส่งให้ subagent ที่ถูกต้อง (ถ้าตั๋วไม่พึ่งกันจะรันขนานกัน)
- ถ้างานต้องแก้ `packages/*` หรือสัญญา API → PM แก้เองก่อน แล้วค่อยกระจายงานที่พึ่งมัน
- จบงาน: PM รัน `typecheck` + `build` ทั้ง 3 แอป แล้วรายงานรวม

---

## 2. Mapping ไฟล์เดิม → โฟลเดอร์ใหม่ (keep / rewrite / cut)

| ปลายทาง | ของเดิม | สถานะ |
|---|---|---|
| **website** | `app/page.tsx` (home) | rewrite — เล่าเรื่องสินค้าเดียว + Guarantee |
| | `brand`, `privacy`, `terms` | keep / แก้ terms ให้ตรง Guarantee ใหม่ |
| | `journal/*` | keep (SEO) ตัดเหลือบทความเรื่องการเดินทางไปหลีเป๊ะ |
| | — | **ใหม่** `/for-resorts` (pitch B2B + ฟอร์ม LOI), `/guarantee`, `/how-it-works` |
| | `destinations`, `experiences`, `stays` | **cut** |
| **client** | `r/[resort]` + `resort-express` | **หัวใจของ funnel** — ลิงก์ที่ฝังในอีเมลยืนยันของรีสอร์ต |
| | `checkout-flow` (993 บรรทัด) | rewrite → flow สั้น: เลขไฟลท์ → เช็ก eligible → ผู้โดยสาร → จ่าย |
| | `trips/[code]` + `trip-ticket` | keep (ตั๋ว + สถานะสด) |
| | `planner` (Time & Tide) | ปรับเป็น "Flight eligibility checker" |
| | `flights` + `live-flight-board` | keep เป็นหน้าเช็กสถานะ |
| | `search`, `split`, rentals | **cut** |
| | `api/payments/*`, `api/trips/*`, `api/auth/*` | ย้ายมา client |
| **partner** | `partner/resort` + `resort-dashboard` | rewrite: Arrival Sync, ยอดคอม 10%, คู่มือ Booking.com Allowlist |
| | `partner/pier` | → **SEATOO Host portal** (เช็กอินแขก, manifest, แจ้งเหตุ) |
| | `partner/driver` | keep |
| | `admin` + `admin-console` | → **Ops console**: Guarantee cases, quota ต่อไฟลท์, delay log |
| | `api/cron/flight-watch` | ย้ายมา partner + **บันทึกเวลาลงจอดจริง** (= Slide 5 ข้อ 3) |
| | `partner/captain`, `partner/shop`, `partner/brand` | **cut** (ผู้เดินเรือเป็น supplier ไม่ใช่ผู้ใช้ระบบในช่วง pilot) |
| **packages** | `lib/types, db, supabase-sync, flights-api, tides, format, session` | ย้ายมา |
| | `lib/engine.ts` | rewrite cutoff (ดูข้อ 3) |
| | `lib/catalog.ts` (699 บรรทัด) | ตัดเหลือ: สินค้า 1 ตัว, รอบเรือ, รีสอร์ตพาร์ทเนอร์, ไฟลท์ eligible |
| | `lib/notifications.ts` (SMS) | + WhatsApp Cloud API (แขก) + LINE OA (ฟร้อนท์รีสอร์ต) |

---

## 3. งานใน `packages/*` ที่ต้องทำก่อน (PM ทำเอง)

1. **Pricing**: สินค้าเดียว 3,400฿/คน ไป–กลับ · ตัวแปร commission 10% ต่อรีสอร์ต · ไม่มีค่าธรรมเนียมแฝง (รวมค่าท่าเรือ/หางยาว/กระเป๋า ยกเว้นค่าอุทยาน 200฿)
2. **Cutoff engine** — ตอนนี้โค้ดใช้ baggage 25 + drive 105 นาที แต่ deck ใช้ 45 + 120 + buffer 60 → ทำให้เป็นค่าตั้งค่าเดียว:
   `cutoff = ปิดเช็กอินเรือ − 45 − 120 − 60` (เรือ 13:30 → ลงจอด ≤ 09:15)
3. **Eligible flights + quota** 4–6 คน/ไฟลท์ (ถ้าเต็มให้ขึ้นว่าเต็ม ไม่ขายเกิน)
4. **Guarantee case model**: สถานะ `on_track → at_risk → rebooked → overnight_provided` + วงเงิน ≤1,500฿/ห้อง · แยก `force_majeure` (ลูกค้าจ่ายที่พักเอง)
5. **Payments**: เพิ่มบัตรผ่าน Omise (THB) — ตอนนี้มีแค่ PromptPay ซึ่งแขกต่างชาติใช้ไม่ได้
6. **Delay log table**: `flight_no, date, scheduled, actual_landing` จาก cron ที่มีอยู่แล้ว

---

## 4. ลำดับงาน (PM กระจาย)

| Phase | งาน | ใคร | ขนานได้ไหม |
|---|---|---|---|
| 0 | ✅ ตั้ง monorepo, ย้ายไฟล์เข้า route groups (ไม่เปลี่ยน behaviour), build ผ่าน | PM | — |
| 1 | core ข้อ 1–6 + เขียน `CONTRACTS.md` | PM | — |
| 2a | website: home ใหม่, `/for-resorts`, `/guarantee`, แก้ terms | website-dev | ✅ |
| 2b | client: `r/[resort]` → booking flow สั้น → Omise card → ตั๋ว + WhatsApp | client-dev | ✅ |
| 2c | partner: resort Arrival Sync, Host portal, Ops console, delay log | partner-dev | ✅ |
| 3 | ลบโค้ดที่ cut, ตรวจ build/typecheck, deploy | PM | — |

---

## 5. สิ่งที่ต้องแก้ด่วนก่อน (ความเสี่ยงทางกฎหมาย)

- **Footer + Terms แสดง `TAT License 34/02918`** (fallback ใน `src/lib/catalog.ts:683`) แต่ deck บอกว่าใบอนุญาตยังอยู่ใน Use of Funds → ถ้ายังไม่ได้ใบอนุญาตจริง ต้องเอาออกทันที
- **Terms ใช้คำว่า "Weather Guarantee"** แต่ deck ระบุว่าเหตุพายุ/งดเดินเรือ ลูกค้าจ่ายที่พักเอง → ต้องแก้ให้ตรงกัน
