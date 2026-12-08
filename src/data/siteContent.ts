import { editingAddOns, editingPackages, otherServices, type AddOn, type EditingPackage, type PriceBand } from './services'
import { portfolioItems, type PortfolioItem } from './portfolio'

export type SortableContent = { id: string; isPublished: boolean; sortOrder: number }

export type ManagedPackage = EditingPackage & SortableContent
export type ManagedAddOn = AddOn & SortableContent
export type ManagedOtherService = {
  name: string
  duration: string
  price: number
  includes: string[]
  note: string
} & SortableContent

export type ManagedPortfolioItem = PortfolioItem & {
  coverImagePath?: string
  videoUrl?: string
  videoStorage?: 'r2' | 'gridfs' | 'external'
  featured: boolean
  isPublished: boolean
  sortOrder: number
}

export type FAQItem = { id: string; question: string; answer: string; category: string; isPublished: boolean; sortOrder: number }
export type PromotionItem = { id: string; title: string; description: string; discountText: string; validFrom: string; validUntil: string; conditions: string[]; ctaUrl: string; isPublished: boolean; sortOrder: number }
export type ReviewItem = { id: string; customerName: string; quote: string; rating: number; imagePath?: string; isPublished: boolean; sortOrder: number }

export const siteColorThemes = [
  { id: 'rose', name: 'Rose Studio', description: 'ธีมปัจจุบัน · งาช้าง ชมพูหม่น เบอร์กันดี', colors: { background: '#f7f5f2', surface: '#fffefa', accent: '#ead4dc', primary: '#792746' } },
  { id: 'sakura', name: 'Sakura Blush', description: 'ชมพูซากุระอ่อนและเบอร์รีนุ่ม', colors: { background: '#fbf6f6', surface: '#fffdfd', accent: '#ebc7d1', primary: '#8c3b59' } },
  { id: 'lavender', name: 'Lavender Petal', description: 'ลาเวนเดอร์นวลและพลัม', colors: { background: '#f7f4f8', surface: '#fffdfd', accent: '#ddd2e7', primary: '#654f79' } },
  { id: 'peach', name: 'Peach Blossom', description: 'พีชครีมและโรสบราวน์', colors: { background: '#fbf5f0', surface: '#fffdfa', accent: '#e9c9b8', primary: '#87515a' } },
] as const

export type SiteColorThemeId = typeof siteColorThemes[number]['id']

export type SiteSettings = {
  colorTheme?: SiteColorThemeId
  brandName: string
  tagline: string
  heroKicker: string
  heroTitle: string
  heroDescription: string
  heroImagePath?: string
  lineId: string
  lineUrl: string
  tiktokUrl: string
  queueStatus: 'open' | 'limited' | 'closed'
  queueMessage: string
  footerDescription: string
}

export type SiteContent = {
  schemaVersion: 1
  settings: SiteSettings
  packages: ManagedPackage[]
  addOns: ManagedAddOn[]
  otherServices: ManagedOtherService[]
  portfolio: ManagedPortfolioItem[]
  faqs: FAQItem[]
  promotions: PromotionItem[]
  reviews: ReviewItem[]
}

const toPriceBand = (price: PriceBand) => ({ min: price.min, max: price.max })

export const createInitialSiteContent = (): SiteContent => ({
  schemaVersion: 1,
  settings: {
    colorTheme: 'rose',
    brandName: '@kittenwearglasses',
    tagline: 'CREATOR & VIDEO STUDIO',
    heroKicker: 'COQUETTE VIDEO EDITING STUDIO',
    heroTitle: '@kittenwearglasses',
    heroDescription: 'ร้านตัดต่อวิดีโอน่ารัก คุมโทนสไตล์ coquette พร้อมช่วยเล่าเรื่องของคุณให้น่าดู',
    heroImagePath: '',
    lineId: '@882xaxoy',
    lineUrl: 'https://line.me/R/ti/p/@882xaxoy',
    tiktokUrl: 'https://www.tiktok.com/@kittenwearglasses',
    queueStatus: 'open',
    queueMessage: 'คิวว่างพร้อมเริ่มงานทันที',
    footerDescription: 'ร้านรับตัดต่อวิดีโอน่ารัก คุมโทนสไตล์ coquette',
  },
  packages: editingPackages.map((item, index) => ({ ...item, price: toPriceBand(item.price), isPublished: true, sortOrder: index })),
  addOns: editingAddOns.map((item, index) => ({ ...item, isPublished: true, sortOrder: index })),
  otherServices: otherServices.map((item, index) => ({ ...item, id: `other-service-${index + 1}`, isPublished: true, sortOrder: index })),
  portfolio: portfolioItems.map((item, index) => ({ ...item, featured: index < 3, isPublished: true, sortOrder: index })),
  faqs: [],
  promotions: [],
  reviews: [],
})
