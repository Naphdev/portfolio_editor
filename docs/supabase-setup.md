# ตั้งค่า Supabase สำหรับหลังบ้าน

ทำขั้นตอนนี้ก่อน CMS Task 1 เพื่อให้ได้ backend จริงและทดสอบ RLS กับบัญชีเจ้าของได้

## 1. สร้าง project และบัญชีเจ้าของ

1. สร้าง Supabase project สำหรับเว็บนี้ และเก็บรหัสฐานข้อมูลใน password manager
2. ตั้ง Authentication ให้รับเฉพาะอีเมลเจ้าของ ปิด public sign-ups และใช้ email magic link (passwordless) ตามข้อเสนอ
3. เชิญ/สร้างบัญชี Auth ให้เจ้าของผ่าน Dashboard; อย่าเปิดหน้า sign-up สำหรับคนทั่วไป
4. คัดลอก User ID (UUID) ของบัญชีเจ้าของไว้สำหรับขั้นตอน bootstrap ด้านล่าง

## 2. เตรียม environment ในเครื่อง

คัดลอก `.env.example` เป็น `.env.local` แล้วใส่ Project URL และ publishable/anon key จาก Supabase Dashboard:

```dotenv
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
```

คีย์ anon/publishable ใช้ใน browser ได้เมื่อ RLS เปิดครบตาม migration; ห้ามใส่ `service_role` key ในตัวแปร `VITE_*`, source code หรือไฟล์ที่ commit

## 3. ใช้ migration และเพิ่ม owner

รัน `supabase/migrations/20261204090000_single_owner_content.sql` ผ่าน Supabase CLI หรือ SQL Editor หลัง Auth สร้างบัญชีเจ้าของแล้ว จากนั้น bootstrap สิทธิ์เจ้าของด้วย SQL Editor โดยแทน UUID ที่ได้:

```sql
insert into public.site_admins (owner_id)
values ('<owner-auth-user-uuid>');
```

ตาราง owner ไม่มี policy ให้ผู้ใช้ทั่วไปเพิ่มตัวเองได้ การเปลี่ยนเจ้าของต้องทำโดย project operator ใน Dashboard/SQL Editor

## 4. Callback ของ email login

เพิ่ม URL ที่ใช้จริงใน Authentication → URL Configuration (Local: `http://localhost:5173/admin/callback`, production: URL ของเว็บตามด้วย `/admin/callback`) ตรวจให้ตรงกับ redirect URL ที่หน้า login ขอ

## 5. ตรวจสอบก่อนเชื่อมเว็บ

- anonymous อ่าน `site_content_published` และภาพปกได้
- anonymous และ authenticated non-owner อ่าน/แก้ `site_content_drafts` ไม่ได้
- owner เพิ่ม/แก้ draft, publish, restore version และ upload/replace/delete ภาพปกได้
- public sign-up ปิดอยู่ และไม่มี service-role key ใน frontend bundle

ยังไม่มี `.env.local` ใน repository; สร้างไว้ในเครื่องหลังได้ Project URL และ key แล้ว ไฟล์นี้ถูก `.gitignore` ไว้
