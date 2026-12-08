# ADR 0001: เลือก React + TypeScript + Vite

- สถานะ: เสนอ
- วันที่: 2026-12-04

## บริบท

เว็บมี 5 route, มี UI โต้ตอบในเครื่องคิดราคาและตัวกรองผลงาน และช่วงแรกยังไม่มี backend หรือ SEO/SSR requirement ที่ยืนยันแล้ว

## การตัดสินใจ

ใช้ React + TypeScript + Vite และ React Router สำหรับ client-side routes; เก็บข้อมูลแพ็กเกจและผลงานเป็น typed local data ก่อน

## เหตุผล

- ทำ UI แบบ component ซ้ำร่วมกันได้ระหว่างหลายหน้า
- TypeScript ช่วยระบุชนิดข้อมูลราคา/รายการเครื่องคิดราคา
- Vite ตั้งต้นเร็วและเหมาะกับเว็บ frontend ขนาดนี้
- ยังไม่แบกรับ backend, account หรือ server rendering ที่ไม่อยู่ใน MVP

## ผลตามมา

- ต้องตั้งค่า SPA fallback บน hosting สำหรับ deep links
- หากภายหลังต้องการ SEO เชิงลึก, dynamic content จาก server หรือ CMS อาจพิจารณา SSR/บริการข้อมูลเพิ่ม
- ไม่มีการ persist ข้อมูลคำสั่งซื้อใน server; ผู้ใช้ส่งสรุปเองผ่าน LINE
