# ADR 0003: ระบบจัดการเนื้อหาเจ้าของคนเดียว

- สถานะ: รับแนวทางแล้ว; รอเชื่อม Supabase project จริง
- วันที่: 2026-12-04

## บริบท

ปัจจุบันข้อมูลแพ็กเกจและผลงานเก็บใน TypeScript ภายใน Vite frontend จึงต้องแก้โค้ดและ build/deploy ทุกครั้งที่เปลี่ยนเนื้อหา ผู้ใช้ต้องการให้เจ้าของคนเดียวจัดการเนื้อหาเว็บได้และดูตัวอย่างก่อนให้ลูกค้าเห็น โดยอัปโหลดภาพปกและใส่ลิงก์วิดีโอ

## การตัดสินใจที่เสนอ

- คง React + TypeScript + Vite สำหรับหน้าเว็บ แล้วเพิ่ม `/admin` สำหรับเจ้าของ
- ใช้ Supabase Auth, PostgreSQL และ Storage; แนะนำ passwordless email link สำหรับ owner email ที่อนุญาตเพียงบัญชีเดียว
- ปิด public sign-up; บัญชีที่ล็อกอินต้องเป็น owner ที่กำหนดไว้เท่านั้น
- แยก `draft` กับ `published` เป็นคนละแหล่งข้อมูล/ตาราง เพื่อไม่ให้ anonymous client อ่าน draft ได้โดยอาศัยเพียงเงื่อนไขใน UI
- เก็บเนื้อหาทั้งเว็บเป็น `SiteContent` JSONB ที่มี schema และ validation ใน TypeScript กลาง; published snapshot อ่านได้สาธารณะ ส่วน draft อ่าน/แก้ไขได้ผ่าน owner session เท่านั้น
- ปุ่มเผยแพร่เรียกฟังก์ชันฝั่งฐานข้อมูลที่ตรวจ owner, เก็บ published snapshot ก่อนหน้า และสลับ snapshot ใหม่ใน transaction เดียว
- เก็บภาพปกใน Storage bucket ที่ public อ่านได้เพื่อแสดงบนเว็บ แต่ RLS อนุญาตให้อัปโหลด/แทนที่/ลบได้เฉพาะ owner; บันทึก path ในข้อมูลผลงาน ส่วนวิดีโอเป็น external URL
- ใช้ Supabase anon key ใน browser ร่วมกับ RLS; ห้ามส่ง service-role key ไปใน frontend หรือ commit secrets

## Domain model

`SiteContent` ประกอบด้วย:

- `settings`: ชื่อแบรนด์, ข้อความ Hero/footer, LINE/TikTok และสถานะคิว
- `packages`: แพ็กเกจหลัก, ราคา `{ min, max }`, สิ่งที่รวม, featured, `isPublished`, `sortOrder`
- `addOns`: บริการเสริมและราคาแยกตาม package ID
- `otherServices`: บริการอื่นและเงื่อนไข
- `portfolio`: หมวด, platform, ratio, tone, description, `coverImagePath`, `videoUrl`, featured, `isPublished`, `sortOrder`
- `faqs`, `promotions`, `reviews`: เนื้อหาเรียงลำดับได้พร้อมสถานะเผยแพร่

`ContentRevision` มี draft ปัจจุบัน, published snapshot และ published snapshots ก่อนหน้าสำหรับ rollback อย่างน้อยหนึ่งเวอร์ชัน

## ทางเลือกที่พิจารณา

- **ใช้ localStorage:** ติดตั้งง่ายแต่ข้อมูลอยู่ใน browser เดียว ไม่ใช่ระบบ login และไม่สามารถกระจายเนื้อหาที่เผยแพร่ให้ลูกค้าทุกคนได้อย่างปลอดภัย
- **แก้ไฟล์แล้ว deploy:** ปลอดภัยและไม่ต้องเพิ่มบริการ แต่เจ้าของจัดการรายการเองจากเว็บไม่ได้
- **สร้าง backend เองบน Workers/D1/R2:** ควบคุมได้มาก แต่ต้องทำระบบ session, policy, schema migration, upload และ publish transaction เอง

## ผลตามมา

- ต้องตั้งค่า Supabase project, owner identity, redirect URL, RLS policies, upload limits และ backup ก่อน production
- หน้าเว็บต้องโหลดข้อมูล published แบบ async และมี loading/error/empty states
- draft preview ต้องอยู่ภายใต้ authenticated owner session; customer routes ใช้ published snapshot เสมอ
- seed ข้อมูลปัจจุบันต้องตรวจทานก่อนเผยแพร่ เพื่อไม่ให้ข้อมูลตัวอย่างกลายเป็นเนื้อหาสาธารณะโดยไม่ตั้งใจ

## ประเด็นรอการยืนยันก่อน implementation

1. ยืนยันการใช้ Supabase หรือเลือก backend อื่น
2. ยืนยัน passwordless email link หรือ email + password
3. กำหนดชนิดไฟล์และขนาดสูงสุดของภาพปก
