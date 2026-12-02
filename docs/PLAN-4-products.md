# แผนปรับโครงสร้าง: PM + 4 Product (CI เดียวกันทุก product)

สถานะ: **ร่าง รออนุมัติ** · วันที่ 2026-12-03 · ผู้เขียน: PM

## 1. เป้าหมาย
- มีแค่ **PM** อยู่บนสุด ใต้ PM มี 4 product แต่ละตัวมีเจ้าของ (agent) เดียว
- **CI แบบเดียวกันทั้ง 4 product:** ขั้นตอนเดียวกัน ชื่อ check เดียวกัน และเกณฑ์ผ่านเดียวกัน
- ทุก product ใช้กติกา, API, login, ข้อความ และหน้าตาชุดเดียวกัน ไม่มีใครทำของตัวเองแยก

## 2. โครงสร้างใหม่

```
PM  (เจ้าของ platform: API, domain, server, seatoo_api, openapi, CI, design tokens)
├── 1. Website + Login/Register   agent: website-dev
├── 2. SEATOO App (แขก)           agent: seatoo-app-dev     (เดิม client-app-dev)
├── 3. Partner App                agent: partner-app-dev
└── 4. Backoffice (หลังบ้าน)      agent: backoffice-dev     (เดิม dashboard-dev)
```

| # | Product | ผู้ใช้ | โฟลเดอร์ (ใหม่) | URL |
|---|---|---|---|---|
| 1 | Website + Login/Register | แขก, คนทั่วไป, ผู้สมัครเป็น partner | `apps/web/src/app/(website)/`, `(account)/` ใหม่, `components/website/`, `components/booking/`, `components/account/` ใหม่ | seatoo.co, `/login`, `/register`, `/account` |
| 2 | SEATOO App | แขก | `apps/seatoo_app/` (เปลี่ยนชื่อจาก `client_app`) | iOS / Android |
| 3 | Partner App | Host, คนขับ, front desk รีสอร์ต | `apps/partner_app/` | iOS / Android |
| 4 | Backoffice | รีสอร์ต, Host, คนขับ, ops/admin (เฉพาะ partner และทีมงาน) | `apps/web/src/app/(backoffice)/` (เปลี่ยนจาก `(dashboard)`), `components/backoffice/` | `/backoffice` (หรือ `/dashboard` เดิม ดูข้อ 8) |
| PM | Platform | — | `packages/domain`, `packages/server`, `packages/seatoo_api`, `packages/design-tokens` ใหม่, `apps/web/src/app/api/`, `apps/web/src/lib/`, `components/shared/`, `docs/api/openapi.yaml`, `.github/` | `/api/v1` |

### ย้ายอะไรไปไหน
- **Login (ย้ายจาก PM ไป Website):** หน้าต่าง login ตอนนี้ฝังอยู่ใน `components/shared/shell.tsx` (ของ PM) และยังเรียก API login ชุดเก่า `/api/auth/*` ที่กรอก OTP 123456 ไว้ให้ล่วงหน้า
  - ส่วนหน้าตา (UI) ย้ายไปเป็น `/login`, `/register`, `/account` ของ Website
  - ตัวระบบ login (session, OTP, token) ยังอยู่ที่ PM ใน `packages/server/auth.ts` และ `/api/v1/auth` เพราะทั้ง 4 product ใช้ร่วมกัน
- **"ทริปของฉัน" ของแขก:** ย้ายจาก `/dashboard` (`traveler-view.tsx`) ไปเป็น `/account` ของ Website ทำให้ Backoffice เหลือเฉพาะ partner และทีมงาน (ต้องอนุมัติ: ข้อ 8)
- **ชื่อ (dashboard → backoffice):** `(dashboard)` เปลี่ยนเป็น `(backoffice)` และ `components/dashboard` เปลี่ยนเป็น `components/backoffice`
- **Portal เก่า:** portal ของ brand, captain และ shop ใน `/partner/*` เป็นงานเก่า ทยอยลบในตั๋ว X-1

## 3. Register / Login — ระบบเดียวทั้ง 4 product
| ใคร | สมัครยังไง | Login ที่ไหน |
|---|---|---|
| แขก | ไม่ต้องสมัครแยก: ใส่เบอร์ + OTP ครั้งแรกระบบสร้างบัญชีให้ (มีชื่อ/อีเมลเพิ่มทีหลังได้) | เว็บ `/login` · SEATOO App |
| รีสอร์ต | สมัครผ่านฟอร์ม `/register/partner` บนเว็บ (ใช้ `partner-leads` เดิม) แล้ว ops อนุมัติใน Backoffice | Backoffice · Partner App |
| Host / คนขับ | ops สร้างบัญชีและกำหนด role ใน Backoffice (สมัครเองไม่ได้) | Partner App · Backoffice |
| ops / admin | PM กำหนดผ่าน env/seed เท่านั้น | Backoffice |

- ทุกช่องทางใช้ `/api/v1/auth` ชุดเดียว (เว็บใช้ cookie `sid`, แอปใช้ Bearer token)
- ลบ `/api/auth/*` ชุดเก่า
- OTP 123456 ใช้ได้เฉพาะโหมดทดสอบ (ตามกติกาเดิม) และห้ามกรอกไว้ให้ล่วงหน้าบนหน้าจอ

## 4. สิ่งที่ต้องสอดคล้องกันทุก product (PM เป็นเจ้าของ)
| เรื่อง | แหล่งข้อมูลเดียว | ทุก product ใช้ยังไง |
|---|---|---|
| กติกาธุรกิจ: ราคา, cutoff, quota, guarantee | `packages/domain` + server | เว็บ/Backoffice เรียกฟังก์ชันเดียวกับ API · แอปแสดงผลจาก API เท่านั้น |
| สัญญา API | `docs/api/openapi.yaml` | เว็บใช้ type ที่ generate จาก spec · แอปใช้ `seatoo_api` |
| สถานะ + ข้อความที่ผู้ใช้เห็น (เช่น "Pay to confirm / รอชำระเงิน") | `packages/design-tokens/strings.json` (EN/TH) | generate เป็น TS และ Dart · ห้ามพิมพ์คำซ้ำเองในแต่ละ product |
| สี, ฟอนต์, ระยะ, มุมโค้ง | `packages/design-tokens/tokens.json` | generate เป็น CSS variables (Tailwind) และ `SeaColors` (Dart) |
| รหัส error | `openapi.yaml` (enum `code`) | ทุก product แปลง code → ข้อความจาก `strings.json` |
| ภาษา | EN + TH ครบทุกหน้า | แอปแขกเริ่มที่ EN · เว็บ, Partner App และ Backoffice เริ่มที่ TH |
| Definition of Done | ข้อ 5 + checklist ใน BACKLOG | เหมือนกันทุกตั๋ว |

## 5. CI — แบบเดียวกันทั้ง 4 product
ใช้ GitHub Actions: workflow กลาง 1 ไฟล์ (`.github/workflows/product.yml`, reusable) + ไฟล์เรียกใช้ product ละ 1 ไฟล์ + `platform.yml` ของ PM

### ขั้นตอน (ชื่อ check เหมือนกันทุก product)
| Check | Website / Backoffice (Next.js) | SEATOO App / Partner App (Flutter) |
|---|---|---|
| `format` | `prettier --check` | `dart format --set-exit-if-changed` |
| `lint` | `eslint` (รวมกฎห้าม import ข้าม product) + `tsc --noEmit` | `flutter analyze` (lint ชุดเดียวกัน `analysis_options.yaml` จาก PM) |
| `test` | `vitest` | `flutter test` |
| `contract` | `tsc` กับ type ที่ generate จาก `openapi.yaml` | build กับ `seatoo_api` ล่าสุด + ทดสอบ model กับตัวอย่างใน spec |
| `build` | `next build` | `flutter build apk --debug` (ทุก PR) · iOS `--no-codesign` (เฉพาะ main และกดรันเอง เพราะ macOS runner แพงกว่า 10 เท่า) |
| `smoke` | Playwright เปิด flow หลักของ product นั้นบน `next start` (โหมดทดสอบ) | flow test 3 flow หลักต่อแอป รันแบบไม่ต้องมีจอ กับ API จำลอง |

**Flow หลักที่ smoke ต้องครอบคลุม**
- **Website:** หน้าแรก → เช็คไฟลต์ → จอง → จ่ายในโหมดทดสอบ → ตั๋ว; login → `/account`
- **Backoffice:** Host check-in, manifest, เคส guarantee, อนุมัติรีสอร์ต
- **SEATOO App:** หาการจองด้วยรหัส, จอง, เปิดหน้าตั๋ว
- **Partner App:** login, check-in (รวม offline queue), เคส

### `platform.yml` (PM)
- `domain` และ `server`: typecheck + unit test
- `openapi.yaml`: `redocly lint` + `oasdiff` เทียบกับ main ถ้าเป็น breaking change ต้องติดป้าย `api-breaking`
- `seatoo_api`: `dart test`
- เมื่อ `packages/*`, `api/` หรือ `openapi.yaml` เปลี่ยน → **รัน CI ของทั้ง 4 product** เพื่อให้รู้ทันทีถ้าสัญญาเปลี่ยนแล้วทำ product ไหนพัง

### กติกา
- **Trigger ตาม path:** แก้ product ไหนก็รัน CI ของ product นั้น แก้ platform รันทั้งหมด
- **Branch protection บน `main`:** ทุก check ข้างบนต้องผ่านก่อน merge
- **1 PR ต่อ 1 product:** ยกเว้น PR ของ PM ที่แก้ platform พร้อมแก้ consumer ทุกตัวใน PR เดียวกัน
- **คำสั่งเดียวกันบนเครื่อง:** `npm run ci:website`, `ci:backoffice`, `ci:seatoo-app`, `ci:partner-app`, `ci:platform` (CI เรียกคำสั่งเดียวกันนี้ ผลบนเครื่องและบน CI จึงตรงกัน)

## 6. ทีมและ sidebar ใน Claude
- **Agent (`.claude/agents/`):**
  - มีแค่ `website-dev`, `seatoo-app-dev`, `partner-app-dev`, `backoffice-dev`
  - เขียน brief ด้วย template เดียวกัน: ตั๋ว, ไฟล์, contract, `npm run ci:<product>` ต้องผ่าน
- **Sidebar กลุ่ม SEATOO:**
  - session PM (อันนี้) ปักหมุดไว้บนสุด
  - session ถาวร 4 อัน ตั้งชื่อ `1 · Website`, `2 · SEATOO App`, `3 · Partner App`, `4 · Backoffice`
  - session ตั๋วเก่า 5 อัน (W-1, W-2, D-1, R-1, K-1) merge ครบแล้ว → archive

## 7. ลำดับงาน
| ลำดับ | ตั๋ว | เจ้าของ | งาน | เสร็จเมื่อ |
|---|---|---|---|---|
| 0 | — | เจ้าของ | merge PR #1→#6 เข้า main ตามลำดับ | main มีงานครบ ไม่มี PR ซ้อนค้าง (ถ้าไม่ merge ก่อน การย้ายโฟลเดอร์จะชนกันทุก PR) |
| 1 | S-1 | PM | ย้ายโฟลเดอร์ + เปลี่ยนชื่อ (ข้อ 2), อัปเดต CLAUDE.md, agents, BACKLOG | `typecheck`, `build`, `flutter test` ผ่าน · URL เดิม redirect ถูก |
| 2 | S-2 | PM | CI skeleton: `product.yml`, `platform.yml`, `ci:*` scripts, eslint/prettier/vitest config, branch protection | ทั้ง 5 workflow เขียวบน PR ทดสอบ (test เริ่มจากชุดที่มี + test อย่างน้อย 1 ไฟล์ต่อ product) |
| 3 | S-3 | PM | Auth เดียว: เว็บย้ายไป `/api/v1/auth`, ลบ `/api/auth/*`, endpoint อนุมัติ partner + กำหนด role | contract check ผ่าน · OpenAPI อัปเดต |
| 4 | S-4 | PM | `packages/design-tokens` (สี + strings EN/TH) + generator TS/Dart | ทั้ง 4 product build ได้ด้วย token ที่ generate |
| 5 (พร้อมกัน) | W-3 | website-dev | `/login`, `/register`, `/register/partner`, `/account` (ทริปของฉัน) ใช้ token + strings | `ci:website` เขียว · smoke ครอบ flow ข้อ 5 |
| 5 | B-1 | backoffice-dev | Backoffice เฉพาะ partner/ops, หน้าอนุมัติรีสอร์ต + สร้างบัญชี Host/คนขับ, ใช้ token + strings | `ci:backoffice` เขียว |
| 5 | A-4 | seatoo-app-dev | เปลี่ยนชื่อเป็น `seatoo_app`, ใช้ token + strings, flow tests | `ci:seatoo-app` เขียว |
| 5 | P-25 | partner-app-dev | ใช้ token + strings, flow tests | `ci:partner-app` เขียว |
| 6 | — | PM | ตรวจ diff ทุกตั๋ว, รัน `ci:*` ครบ, อัปเดต BACKLOG/CONTRACTS, รายงานเจ้าของ | ทุก check บน main เขียว |

ตั๋วเดิมใน BACKLOG ย้ายไปอยู่ใต้ product ใหม่ (ทั้งตั๋ว `dashboard` และ `client`) ส่วน P-16 (ย้าย DB ไป Supabase) ยังเป็นงานด่วนอันดับ 1 ของ PM แยกจากแผนนี้

## 8. ต้องให้เจ้าของตัดสินใจ
1. **"ทริปของฉัน" ของแขก:** เดิมตกลงกันว่า `/dashboard` ใช้ได้ทั้ง partner และแขก แผนนี้เสนอย้ายส่วนของแขกไปเป็น `/account` บนเว็บ ให้ Backoffice เป็นของ partner อย่างเดียว *(แนะนำ: ย้าย)*
2. **Website กับ Backoffice deploy แยกกันไหม:**
   - *(แนะนำ)* ตอนนี้ยังใช้ Next.js deploy เดียว (seatoo.co, cookie login เดียว, DB เดียว) แต่แยกโฟลเดอร์ เจ้าของ และ CI เด็ดขาด
   - แยกเป็น 2 deploy (เช่น `partners.seatoo.co`) ได้ทีหลัง แต่ต้องทำ P-16 ก่อน เพราะตอนนี้ DB เป็นไฟล์ JSON ที่แต่ละ deploy จะเห็นคนละชุด

## 9. ความเสี่ยง
- **ย้ายโฟลเดอร์ทีเดียวเยอะ:** ทำใน PR เดียวของ PM หลัง merge ครบ และไม่มีตั๋วอื่นเปิดค้างระหว่างนั้น
- **ค่า GitHub Actions (repo private):** iOS build เฉพาะ main/กดรันเอง · cache npm/pub · ยกเลิก run เก่าเมื่อ push ซ้ำ (concurrency)
- **เว็บแทบไม่มี test:** S-2 เริ่มจาก smoke ของ flow หลักก่อน แล้วเพิ่ม unit test ทีละตั๋ว ไม่ปล่อยให้ CI เขียวเพราะไม่มี test
