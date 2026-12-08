# ย้ายไฟล์วิดีโอไป Cloudflare R2

ระบบอัปโหลดวิดีโอใหม่ใช้ presigned URL: API ออก URL ชั่วคราวให้ browser ส่งไฟล์ตรงเข้า R2 แล้ว MongoDB เก็บ URL สำหรับเล่นคลิป ส่วนคลิปเก่าที่ยังอยู่ใน MongoDB GridFS ย้ายได้จากปุ่ม **ย้ายคลิปเดิมไป R2** ในหน้า Admin

## ตั้งค่า R2

1. สร้าง R2 bucket และเปิด public access ผ่าน `r2.dev` สำหรับทดสอบ หรือผูก custom domain สำหรับใช้งานจริง
2. สร้าง R2 API token ที่มีสิทธิ์ Object Read & Write เฉพาะ bucket นี้
3. ตั้ง CORS ของ bucket ให้ยอมรับ origin ของเว็บ และ method `PUT`, `GET`, `HEAD`; allow header `Content-Type`; expose `ETag`.
4. เพิ่มค่าต่อไปนี้ใน environment ของ API server (ห้ามใช้ prefix `VITE_`):

```env
R2_ACCOUNT_ID=your-cloudflare-account-id
R2_ACCESS_KEY_ID=your-r2-access-key-id
R2_SECRET_ACCESS_KEY=your-r2-secret-access-key
R2_BUCKET=video-editing
R2_PUBLIC_BASE_URL=https://media.example.com
```

5. Restart/redeploy API server. `GET /api/health` จะแสดง `videoStorage: "r2"` เมื่อ config ครบ.
6. Deploy frontend ล่าสุด. คลิปใหม่อัปโหลดตรงไป R2; เปิดผลงานเดิมใน Admin แล้วใช้ **ย้ายคลิปเดิมไป R2** เพื่อย้ายไฟล์ออกจาก GridFS จากนั้นบันทึกและเผยแพร่.

MongoDB ยังเก็บ URL และรายละเอียดผลงานเท่านั้น ไฟล์วิดีโอใหม่จะไม่ถูกส่งผ่าน MongoDB
