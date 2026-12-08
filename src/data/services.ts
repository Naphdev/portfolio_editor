export type PriceBand = { min: number; max: number }
export type EditingPackage = {
  id: string
  name: string
  duration: string
  price: PriceBand
  description: string
  includes: string[]
  featured?: boolean
}

export const editingPackages: EditingPackage[] = [
  {
    id: 'short', name: 'คลิปสั้น Shorts / Reels / TikTok', duration: 'ไม่เกิน 1 นาที',
    price: { min: 350, max: 350 }, featured: true,
    description: 'คอนเทนต์สั้นกระชับ ดึงดูดสายตา พร้อมลงโซเชียล',
    includes: ['ใส่ Text ตัวหนังสือน่ารัก', 'คัดเพลงและ SoundFX เข้าจังหวะ', 'คุมโทนสีน่ารักสไตล์ coquette', 'Transition สมูท ไหลลื่น', 'จัดลำดับเรื่องราวให้น่าติดตาม'],
  },
  {
    id: 'vlog-short', name: 'Vlog สั้น / คอนเทนต์สั้น', duration: '1–3 นาที',
    price: { min: 400, max: 800 },
    description: 'เหมาะกับ Vlog รายวัน รีวิวสินค้า และสรุปกิจกรรม',
    includes: ['ใส่ Text บรรยายและหัวข้อ', 'Sound Effects และเพลงประกอบ', 'คุมโทนสีคลิปให้ละมุนตา', 'ตัดต่อตามจังหวะบรีฟ', 'แก้ไขงานฟรี 2 ครั้ง'],
  },
  {
    id: 'vlog-full', name: 'Vlog เต็ม / สรุปทริปท่องเที่ยว', duration: '3–5 นาที',
    price: { min: 900, max: 1000 },
    description: 'เล่าเรื่องเที่ยว คาเฟ่ ไลฟ์สไตล์ และคอนเทนต์แบบเจาะลึก',
    includes: ['จัดลำดับเรื่องราวอย่างมืออาชีพ', 'แทรก Text และ Graphic น่ารัก', 'เลือกเพลงประกอบหลายช่วง', 'คุมโทนภาพสม่ำเสมอ', 'ส่งไฟล์ความละเอียดสูง HD/4K'],
  },
]

export type AddOn = { id: string; name: string; description: string; prices: Record<string, number> }

export const editingAddOns: AddOn[] = [
  { id: 'subtitles', name: 'ใส่ซับไตเติลภาษาไทย', description: 'แกะคำพูดและจัดวางฟอนต์ให้อ่านง่าย', prices: { short: 100, 'vlog-short': 150, 'vlog-full': 200 } },
  { id: 'voiceover', name: 'พากย์เสียงภาษาไทย', description: 'เสียงบรรยายโทนสดใสน่าฟัง', prices: { short: 150, 'vlog-short': 200, 'vlog-full': 250 } },
  { id: 'srt', name: 'จัดแต่งไฟล์ซับ SRT ที่ลูกค้ามี', description: 'นำเข้าและปรับฟอนต์ให้เข้ากับคลิป', prices: { short: 50 } },
]

export const otherServices = [
  { name: 'คิดคอนเทนต์ TikTok / Reels', duration: '1 ไอเดีย · ไม่เกิน 1 นาที', price: 200, includes: ['คิด Hook และคอนเซปต์', 'เขียนสคริปต์หรือบทพูด', 'วางลำดับเรื่องและ CTA', 'แก้ไขฟรี 1 ครั้ง'], note: 'ไม่รวมถ่ายทำและตัดต่อวิดีโอ · ส่งงาน 1–2 วัน' },
  { name: 'Content Creation ครบจบในคลิปเดียว', duration: '1–2 นาที', price: 3000, includes: ['คิดคอนเทนต์และเขียน Storyboard', 'ถ่ายทำวิดีโอ 1 คลิป', 'ตัดต่อพร้อม Text / Subtitle / Sound Effect', 'แก้ไขฟรี 2 ครั้ง'], note: 'ส่งงาน 3–5 วันหลังถ่ายทำ · อาจมีค่าเดินทาง/Talent/สถานที่เพิ่มเติม' },
]

export const formatPrice = (price: PriceBand | number) => {
  if (typeof price === 'number') return price.toLocaleString('th-TH')
  if (price.min === price.max) return price.min.toLocaleString('th-TH')
  return `${price.min.toLocaleString('th-TH')}–${price.max.toLocaleString('th-TH')}`
}
