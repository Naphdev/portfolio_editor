# @kittenwearglasses Video Editing Studio

เว็บร้านตัดต่อวิดีโอที่ทำด้วย React, TypeScript และ Vite โดยอิงแนวดีไซน์จากเว็บตัวอย่างที่ผู้ใช้ระบุ

## เริ่มต้น

```sh
npm install
npm run dev
```

## ตรวจ production build

```sh
npm run build
npm run preview
```

## เส้นทาง MVP

- `/` หน้าแรก
- `/services` บริการและราคา
- `/calculator` เครื่องคิดราคา
- `/portfolio` ผลงาน
- `/contact` ติดต่อ / สั่งงาน

แผนและเกณฑ์ผ่านแต่ละ task อยู่ใน [PLAN.md](./PLAN.md); การตัดสินใจด้านเทคโนโลยี, โมเดลราคา และข้อเสนอระบบหลังบ้านอยู่ใน `docs/adr/`. แบบจำลองคำศัพท์รวมอยู่ใน [docs/glossary.md](./docs/glossary.md).

ระบบหลังบ้านและขั้นตอนสร้างบัญชี/เชื่อม Supabase ระบุไว้ใน [docs/supabase-setup.md](./docs/supabase-setup.md). อย่าใส่ Supabase service-role key ใน Vite frontend.

## Deploy บน Render (Web Service เดียว)

ไฟล์ `render.yaml` ตั้งค่าให้ Render สร้าง Node Web Service เดียว โดย Express เสิร์ฟทั้ง API (`/api`) และหน้าเว็บ Vite ที่ build แล้วจากโดเมนเดียวกัน จึงไม่ต้องตั้ง `VITE_API_BASE_URL` สำหรับการ deploy รูปแบบนี้

1. เชื่อม repository นี้กับ Render แล้วสร้าง service จาก Blueprint (`render.yaml`) หรือสร้าง Web Service แบบ Manual
2. ใช้ Build Command `npm ci --include=dev && npm run build` และ Start Command `npm start`
3. เพิ่ม environment variables ใน Render Dashboard: `MONGODB_URI`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_TOKEN_SECRET` (อย่างน้อย 32 ตัวอักษร)
4. หากใช้ Cloudflare R2 สำหรับคลิป ให้เพิ่ม `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_BASE_URL`
5. ตรวจ `https://<service>.onrender.com/api/health`; เมื่อพร้อมใช้งานจะแสดง `database: "connected"`

อย่านำ `.env` ขึ้น Git หรือคัดลอก secret ลง `render.yaml`; Render จัดเก็บค่าจริงใน Environment của service
