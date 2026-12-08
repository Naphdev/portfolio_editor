import type { AddOn, EditingPackage } from './services'

export type OrderClip = { id: string; packageId: string; addOnIds: string[] }
export type Estimate = { subtotal: number; rushFee: number; total: number; deposit: number; balance: number }

export const createClip = (packageId = ''): OrderClip => ({ id: crypto.randomUUID(), packageId, addOnIds: [] })

export function calculateEstimate(clips: OrderClip[], rush: boolean, packages: EditingPackage[], addOnItems: AddOn[]): Estimate {
  const subtotal = clips.reduce((sum, clip) => {
    const pkg = packages.find((item) => item.id === clip.packageId)
    if (!pkg) return sum
    const addOns = clip.addOnIds.reduce((addOnSum, id) => {
      const addOn = addOnItems.find((item) => item.id === id)
      return addOnSum + (addOn?.prices[pkg.id] ?? 0)
    }, 0)
    return sum + pkg.price.min + addOns
  }, 0)
  const rushFee = rush ? Math.ceil(subtotal * 0.5) : 0
  const total = subtotal + rushFee
  const deposit = rush ? total : Math.ceil(total * 0.5)
  return { subtotal, rushFee, total, deposit, balance: total - deposit }
}

export const formatBaht = (amount: number) => `${amount.toLocaleString('th-TH')} บาท`
