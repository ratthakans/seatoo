# PM Backlog

สถานะ: `todo` · `doing` · `review` · `done` · เจ้าของ: `PM` · `website-dev` · `client-dev` · `partner-dev`

## Phase 0 — โครงสร้าง (done)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| P0-1 | Monorepo (`apps/web`, `packages/domain`, `packages/server`), 3 route groups, CLAUDE.md + agents | PM | done |

## Phase 0.5 — แก้ด่วน (ความเสี่ยงกฎหมาย)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| L-1 | เอา fallback `TAT License 34/02918` ออก (`packages/domain/src/catalog.ts`) ถ้ายังไม่มีใบอนุญาตจริง — แสดงเฉพาะเมื่อ env ตั้งไว้ | PM | todo — รอเจ้าของยืนยันสถานะใบอนุญาต |
| L-2 | Terms: เปลี่ยน "Weather Guarantee" ให้ตรง Seamless Arrival Guarantee + Force Majeure (ลูกค้าจ่ายที่พักเอง) | website-dev | todo |

## Phase 1 — Core (PM)
| # | งาน | สถานะ |
|---|---|---|
| C-1 | Pricing สินค้าเดียว 3,400฿ + commission 10% ต่อรีสอร์ต | todo |
| C-2 | Cutoff engine: `ปิดเช็กอินเรือ − 45 − 120 − 60` เป็น config (โค้ดตอนนี้ใช้ 25+105) | todo |
| C-3 | Eligible flights + quota 4–6 คน/ไฟลท์ | todo |
| C-4 | Guarantee case model (`on_track → at_risk → rebooked → overnight_provided`, `force_majeure`) | todo |
| C-5 | Omise บัตร (THB) นอกจาก PromptPay | todo |
| C-6 | Delay log table จาก cron flight-watch | todo |
| C-7 | API `/api/v1` + auth แบบ cookie และ Bearer (เตรียม SEATOO App) | todo |
| C-8 | WhatsApp Cloud API (แขก) + LINE OA (ฟร้อนท์รีสอร์ต) | todo |

## Phase 2 — ขนานกัน (หลัง Phase 1)
| # | งาน | เจ้าของ | สถานะ |
|---|---|---|---|
| W-1 | Home ใหม่ (สินค้าเดียว), `/for-resorts` + ฟอร์ม LOI, `/guarantee`, `/how-it-works` | website-dev | todo |
| K-1 | `/r/[resort]` → flow สั้น: เลขไฟลท์ → eligible → ผู้โดยสาร → จ่าย → ตั๋ว | client-dev | todo |
| K-2 | Planner → Flight eligibility checker | client-dev | todo |
| R-1 | Resort dashboard: Arrival Sync, ยอดคอม, คู่มือ Booking.com Allowlist | partner-dev | todo |
| R-2 | Pier portal → SEATOO Host portal (เช็กอิน, manifest, แจ้งเหตุ) | partner-dev | todo |
| R-3 | Admin → Ops console (Guarantee cases, quota, delay log) | partner-dev | todo |

## Phase 3 — ตัดของเก่า (PM)
| # | งาน | สถานะ |
|---|---|---|
| X-1 | ลบ stays / experiences / destinations / search / split / captain / shop / brand portal + catalog ที่ไม่ใช้ | todo |
