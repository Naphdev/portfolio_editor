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
