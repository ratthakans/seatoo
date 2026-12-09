# วิธี deploy SEATOO

> เจ้าของงาน: `devops` (ร่วมกับ PM) · เจ้าของบริษัทเป็นคนกดอนุมัติขั้นที่มี 🔑

## ภาพรวม

```
แก้โค้ด → PM commit + push main → GitHub CI (5 ส่วน × 6 ขั้น, all-green)
        → Vercel สร้าง preview อัตโนมัติทุก push
        → 🔑 production (seatoo.co) = branch ที่ตั้งเป็น Production Branch ใน Vercel
```

- เว็บ + API: Next.js ตัวเดียว `apps/web` บน Vercel (project `seatoo`, ภูมิภาค `sin1` สิงคโปร์) · cron 3 ตัวใน `apps/web/vercel.json`
- แอป: `apps/seatoo_app` (แขก) และ `apps/partner_app` (พาร์ตเนอร์) → TestFlight / Google Play internal test
- **สถานะ 9 ธ.ค. 2026:** Production Branch ยังเป็น `feat/4-products` (โค้ด 4 ธ.ค.) · งาน v10 บน `main` เป็น preview เท่านั้น

## ขั้นตอนขึ้นเว็บจริง (ทุกครั้ง)

1. **เช็ก** — `npm run deploy:check` (รันเทสต์ทั้ง 5 ส่วน ~10 นาที) ต้องจบด้วย `READY`
   - ถ้า `NOT READY` จะบอกว่าต้องแก้อะไร: ยังไม่ push, มีไฟล์ค้าง, ตั๋วก่อนเปิดจริง (GL-\*) ยังไม่เสร็จ, เทสต์ตก
2. **เขียน release note** ใน [RELEASES.md](pm/RELEASES.md): วันที่, commit, อะไรเปลี่ยนสำหรับแขก/พาร์ตเนอร์, env ที่ต้องมี, วิธีถอย
3. 🔑 **เจ้าของ:** ตรวจ env ใน Vercel → Settings → Environment Variables (ดูรายชื่อใน `apps/web/.env.example` และ [GO-LIVE](GO-LIVE-v8.0.md) ข้อ 1)
4. 🔑 **เจ้าของ:** ครั้งแรกเท่านั้น — Vercel → Settings → Git → Production Branch = `main` · ครั้งต่อไป push `main` = ขึ้นเว็บจริงเอง
5. **ตรวจหลังขึ้น 15 นาที** (devops): เปิด seatoo.co, `/explore`, `/book`, `/api/v1/routes` · ดู Vercel → Logs ว่าไม่มี error ใหม่ · รายงานผล

## ถ้าพัง — ถอยกลับ (rollback)

1. 🔑 Vercel → Deployments → เลือกตัวก่อนหน้าที่ดี → ⋯ → **Instant Rollback / Promote to Production** (ไม่กี่วินาที)
2. ฐานข้อมูลไม่ถอยตาม — ถ้า release เปลี่ยนรูปข้อมูล ต้องเขียนไว้ใน release note ก่อนขึ้น
3. แก้บน `main` → ผ่าน `deploy:check` → ขึ้นใหม่

## แอปมือถือ (ทำเมื่อพร้อม)

- ต้องมีก่อน: บัญชี Apple Developer + Google Play Console (เจ้าของสมัคร), ไอคอน, ข้อความร้านค้า, นโยบายความเป็นส่วนตัว (มีที่ `/privacy`)
- `devops` ตั้ง signing + build แล้วส่ง TestFlight / internal test · เจ้าของกดส่งรีวิวในสโตร์
- ค่า server ของแอปแขก: `https://seatoo.co` (ต้องให้เว็บจริงเป็นเวอร์ชันที่ตรงกับแอปก่อน)

## คำสั่งที่ใช้

| คำสั่ง                              | ทำอะไร                                      |
| --------------------------------- | ------------------------------------------- |
| `npm run deploy:check`            | เช็กทั้งหมดก่อน deploy → READY / NOT READY      |
| `npm run deploy:check -- --no-ci` | เช็กเร็ว ข้ามเทสต์ (ใช้เมื่อเพิ่งรันเทสต์ผ่าน commit นี้) |
| `npm run ci:all`                  | รันเทสต์ทั้ง 5 ส่วน                              |
| `npm run ci:<product>`            | รันเทสต์ส่วนเดียว                               |
