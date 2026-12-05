# SEATOO — Master Edition v8.0 (Auto-Ops & Data-Driven Platform)

> **อนุมัติ 2026-12-05** · ต่อยอดจาก `PLAN-v7.1-direction.md`, `PLAN-v8-sea-trip.md`, และ `PLAN-v9-thai-islands.md`
> **เป้าหมาย:** สร้างแพลตฟอร์ม Airport-to-Resort Hospitality ระดับโลกที่ขับเคลื่อนด้วยระบบอัตโนมัติ (Auto-Ops) และข้อมูลเวลาเดินทางจริง (Route Telemetry Data) — นำร่องเส้นทางแรกที่ประเทศไทย (**HDY → ปากบารา → เกาะหลีเป๊ะ**) ให้ผ่านเกณฑ์กำไรและคุณภาพก่อนขยายสู่ 12 เกาะไทยและอาเซียน

---

## 1. หลักการสถาปัตยกรรม (4 เสาหลัก v8.0)

1. **Zero Staff at Airport → Auto-Dispatch (Gate 4):**
   - สนามบินหาดใหญ่ **0 Full-Time Staff** → แทนที่ด้วยระบบ Auto-Dispatch ส่งรูปคนขับ + ชื่อ + ทะเบียนรถ + ปักหมุดจุดนัด (**Gate 4**) + เวลารถตู้ให้แขกทาง WhatsApp และบนหน้าตั๋วอัตโนมัติ
   - คนขับยืนยันสถานะผ่าน **Partner App** หรือ **Driver Magic Link (1-tap บนเว็บผ่าน LINE OA)** ไม่ต้องล็อกอินซับซ้อน
   - **1 Lean Pier Coordinator ที่ท่าเรือปากบาราจุดเดียว** ทำงานตามสัญญาณแจ้งเตือนจากระบบ (ออกบอร์ดดิ้งพาส + ผ้าเย็นรอที่ Counter B)

2. **3-Moment Automation Engine + Route Telemetry Data:**
   - **จังหวะ 1 (Gate 4 — ก่อนเครื่องลง & เมื่อดีเลย์):** Flight Status API จับเวลาลงจอดจริง → ถ้าดีเลย์ ระบบเปิดเคส `at_risk`, ยิง WhatsApp ปลอบแขก/แจ้งรอบรถใหม่อัตโนมัติ, และแจ้งเตือน Ops/Host · Cron เช็กเฉพาะวันที่มี confirmed booking + ช่วงเวลาบินจริง เพื่อคุมต้นทุน API ให้อยู่ในงบ 3–5฿/ทริป
   - **จังหวะ 2 (ท่าเรือปากบารา — ก่อนถึง 15 นาที):** เมื่อคนขับกด `picked_up` ที่ Gate 4 → ระบบคำนวณ ETA ท่าเรือ (`+105 นาที`) → แจ้งเตือน Pier Coordinator ล่วงหน้า 15 นาที + ยิง WhatsApp `pier_welcome` (Counter B + boarding pass)
   - **จังหวะ 3 (โป๊ะหาดพัทยา — ก่อนถึง 15 นาที):** เมื่อ Pier Coordinator กดเช็กอินลงเรือ (`pier`) → คำนวณ ETA โป๊ะ (`+75 นาที`) → ยิง **LINE Arrival Sync** เข้ากลุ่มฟร้อนท์โรงแรมอัตโนมัติ (ระบุชื่อแขก, จำนวนคน, ห้อง/วิลล่า, วิธีรับหน้าโป๊ะ)
   - **Route Telemetry Data:** บันทึก timestamp จริงทุกช่วง (`flightLanded → gate4Arrived → gate4PickedUp → pierArrived → boatDeparted → beachArrived`) เพื่อสร้าง **Dynamic Cutoff Engine** ที่ปรับ buffer ตามสถิติจริงรายสายการบิน/ฤดู

3. **ปิดจุดบอดหน้างานครบ 5 ข้อ:**
   - **Outbound Cutoff:** `ปิดเช็กอินเรือ − 45 (กระเป๋า) − 120 (รถตู้) − 60 (สำรองดีเลย์)` → เรือ `13:30` ไฟล์ทต้องลง ≤ `09:15` (โควตา ≤ 4 คน/ไฟล์ทช่วง 60 วันแรก)
   - **Inbound Cutoff (ขากลับ):** เรือ `09:30` → ไฟล์ทออก HDY ≥ `15:30` · เรือ `11:30` → ≥ `17:30` · เรือ `13:30` → ≥ `19:30` · ToS ระบุชัดไม่คุ้มครองค่าตั๋วเครื่องบินใหม่กรณีเหตุสุดวิสัย
   - **Zero-Fee Rollover:** ติดตามและบันทึกเคสเลื่อนเรือฟรี vs ต้นทุนที่พักจริง (≤ `1,500฿/ห้อง` เฉพาะ flight delay)
   - **100% Cashless Pontoon Handover:** รวบค่าท่าเรือและเรือหางยาวหน้าโป๊ะ (50฿/คน) จบตั้งแต่หน้าจอง + ระบุ `pontoonProtocol` ต่อรีสอร์ต (`resort_boat` vs `longtail_taxi`) ชัดเจน (ไม่รวมเฉพาะค่าเข้าอุทยานฯ 200฿ ต่างชาติ / 40฿ ไทย จ่ายหน้างานตามระเบียบราชการ)
   - **OTA Allowlist & Direct Kit:** ชุดเครื่องมือใน Resort Backoffice สำหรับตั้งค่า Booking.com Allowlist + เทมเพลต WhatsApp Concierge สำหรับแขก Agoda + ลิงก์/QR จองตรง

4. **Payment Gateway & Unit Economics (ใช้ Stripe Checkout ก่อนใน Phase 1):**
   - ใช้ **Stripe Checkout** (บัตร + 3DS + PromptPay) ที่ผูกบัญชีจริงแล้ว (`S-10`, `S-11`) พร้อมออกแบบ `payments.ts` แบบ provider-agnostic เพื่อให้สลับ/เพิ่ม Omise THB ในอนาคตเมื่อปริมาณธุรกรรมคุ้ม
   - คำนวณประมาณการต้นทุนใน `quote.ts` ตามเรต Stripe จริง (แยก PromptPay 1.65%+VAT vs บัตร/ต่างประเทศ) และแสดง **Actual Contribution Margin** หลังหัก `costAbsorbed` ใน Admin Validation Gate Dashboard
   - โหมด **Lean Auto-Ops** (OpEx `35,000฿/เดือน`) — จุดคุ้มทุน ~`35–43` คน/เดือน (ขึ้นกับสัดส่วนบัตร ตปท. vs PromptPay)

---

## 2. เกณฑ์ Go/No-Go Validation Gate (ติดตามสดใน Backoffice)

- **ด่านที่ 1 (วันที่ 1–30 — Supply & Hotel Gate):**
  - เซ็นสัญญา Wholesale Rate + Zero-Fee Rollover + คิวรถตู้ + 1 Pier Coordinator ปากบารา
  - รีสอร์ตบูติก ≥ 5 แห่งติดตั้งลิงก์ `/r/[resort]`, ตั้งค่า Booking.com Allowlist และเชื่อมต่อ LINE Arrival Sync
- **ด่านที่ 2 (วันที่ 31–90 — Commercial & Ops Gate):**
  - Paid Passengers สะสม **60–100 คน** ที่ราคา `3,400฿`
  - **Actual Contribution Margin** เฉลี่ย **≥ 800฿/คน** (หลังหัก Payment Fee จริง + ต้นทุนแก้เหตุจริง)
  - **Completion Rate** ส่งถึงปลายทางสำเร็จ **≥ 98%**

---

## 3. แผนขยาย (หลังผ่านด่านที่ 2)

- **ฐานที่เตรียมไว้แล้ว (คงอยู่ไม่ลบ):** Island Guide (`V-4..V-6`), Sea Forecast (`V-8`), Multi-Route + Waitlist (`I-1`, `I-2` สำหรับ 6 เกาะคลื่น 2: พะงัน เต่า กูด หมาก พีพี ยาวน้อย)
- **Phase 2 (Dual-Coast Thailand):** เปิดคลื่น 2 ทีละคู่ตามเช็กลิสต์หน้างาน + Curated Stay Package หลังได้ใบอนุญาต ททท. (`V-2`)
- **Phase 3 (ASEAN Ferry Islands):** Nusa Penida, Bohol, Boracay ด้วยระบบ Auto-Ops ชุดเดียวกัน
