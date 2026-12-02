# Contracts (PM ดูแล)

สัญญาระหว่าง `packages/*`, `/api/*` และ 3 กลุ่ม (รวม SEATOO App ในอนาคต) — เปลี่ยนเมื่อไหร่ต้องอัปเดตที่นี่ก่อนส่งงานให้ subagent

## Packages
- `@seatoo/domain/{types,catalog,engine,format,journal,tides,flights}` — pure TS
- `@seatoo/server/{db,notifications,supabase-sync,flights-api}` — server-only

## API (ปัจจุบัน, ยังไม่ versioned)
`/api/auth/*`, `/api/trips`, `/api/trips/[code]`, `/api/payments/{promptpay,webhook}`, `/api/partner`, `/api/admin`, `/api/flights`, `/api/cron/flight-watch`, `/api/search`, `/api/splits/[id]`, `/api/advisory`, `/api/misc`

> Phase 1 (C-7) จะย้ายเข้า `/api/v1/*` และนิยาม request/response ไว้ที่นี่
