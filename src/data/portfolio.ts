export type PortfolioItem = { id: string; title: string; category: 'Shorts/Reels/TikTok' | 'Vlog' | 'กราฟิก'; platform: 'TikTok' | 'Instagram' | 'YouTube' | 'Graphic'; ratio: 'vertical' | 'horizontal'; tone: string; description: string }

export const portfolioItems: PortfolioItem[] = [
  { id: 'cafe-review', title: 'Cafe review', category: 'Shorts/Reels/TikTok', platform: 'TikTok', ratio: 'vertical', tone: 'รีวิวคาเฟ่', description: 'คลิปรีวิวคาเฟ่โทนอุ่น ตัดตามจังหวะเพลง พร้อมข้อความสั้นอ่านง่าย' },
  { id: 'fashion-brand', title: 'Fashion story', category: 'Shorts/Reels/TikTok', platform: 'Instagram', ratio: 'vertical', tone: 'แฟชั่น & ไลฟ์สไตล์', description: 'คอนเทนต์แฟชั่นพร้อมคุมโทนสีและเน้นรายละเอียดสินค้า' },
  { id: 'daily-vlog', title: 'A little vlog', category: 'Vlog', platform: 'TikTok', ratio: 'vertical', tone: 'Vlog ประจำวัน', description: 'Vlog สั้นเรียงเรื่องราวแบบละมุน พร้อม sound effect เบา ๆ' },
  { id: 'lemon-review', title: 'Lemon8 review', category: 'Shorts/Reels/TikTok', platform: 'Instagram', ratio: 'vertical', tone: 'รีวิวสินค้า', description: 'รีวิวสินค้าแนวตั้งพร้อมหัวข้อและข้อความสรุปจุดเด่น' },
  { id: 'interview', title: 'Mini interview', category: 'Shorts/Reels/TikTok', platform: 'YouTube', ratio: 'vertical', tone: 'สัมภาษณ์', description: 'ตัดช่วงสัมภาษณ์ให้กระชับ พร้อมจัดวางซับให้อ่านง่าย' },
  { id: 'night-vlog', title: 'Night walk', category: 'Vlog', platform: 'YouTube', ratio: 'horizontal', tone: 'Travel vlog', description: 'วิดีโอเล่าเรื่องบรรยากาศกลางคืนพร้อมคุมสีภาพต่อเนื่อง' },
  { id: 'cover-art', title: 'Soft pink cover', category: 'กราฟิก', platform: 'Graphic', ratio: 'horizontal', tone: 'ปกคลิป', description: 'ตัวอย่างแนวทางภาพปกคลิปโทนชมพูและตัวอักษรเด่น' },
  { id: 'story-poster', title: 'Cafe story poster', category: 'กราฟิก', platform: 'Graphic', ratio: 'vertical', tone: 'โปสเตอร์', description: 'ตัวอย่างโปสเตอร์ story สำหรับโปรโมตร้านคาเฟ่' },
  { id: 'trip-recap', title: 'Weekend getaway', category: 'Vlog', platform: 'YouTube', ratio: 'horizontal', tone: 'สรุปทริป', description: 'วิดีโอสรุปทริปพร้อมภาพบรรยากาศและจังหวะเล่าเรื่อง' },
  { id: 'product-cut', title: 'Daily beauty pick', category: 'Shorts/Reels/TikTok', platform: 'TikTok', ratio: 'vertical', tone: 'Beauty review', description: 'รีวิวบิวตี้ไอเท็มพร้อม text callout และเพลงประกอบ' },
]
