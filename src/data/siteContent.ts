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

export type SiteSettings = {
  brandName: string
  tagline: string
  heroKicker: string
  heroTitle: string
  heroDescription: string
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
    brandName: '@kittenwearglasses',
    tagline: 'CREATOR & VIDEO STUDIO',
    heroKicker: 'COQUETTE VIDEO EDITING STUDIO',
    heroTitle: '@kittenwearglasses',
    heroDescription: 'ร้านตัดต่อวิดีโอน่ารัก คุมโทนสไตล์ coquette พร้อมช่วยเล่าเรื่องของคุณให้น่าดู',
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
