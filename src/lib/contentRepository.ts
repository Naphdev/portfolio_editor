import type { SiteContent } from '../data/siteContent'
import { isLocalOwnerSession, isSupabaseConfigured, supabase } from './supabase'

export type PublishedRevision = { revision: number; published_at: string }
const CONFIGURED_API_BASE = String(import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
const API_BASE = import.meta.env.DEV ? (CONFIGURED_API_BASE || '') : CONFIGURED_API_BASE
const API_PREFIX = API_BASE ? `${API_BASE}/api` : '/api'
const TOKEN_KEY = 'kitten-studio-api-session'
const token = () => sessionStorage.getItem(TOKEN_KEY)

async function api<T>(path: string, options: RequestInit = {}, authenticated = false): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (authenticated) {
    const value = token()
    if (!value) throw new Error('กรุณาเข้าสู่ระบบเจ้าของก่อน')
    headers.set('Authorization', `Bearer ${value}`)
  }
  const response = await fetch(`${API_PREFIX}${path.replace(/^\/api/, '')}`, { ...options, headers })
  if (response.status === 204) return undefined as T
  const body = await response.json().catch(() => ({})) as { error?: string } & T
  if (!response.ok) {
    if (response.status === 401 && authenticated) sessionStorage.removeItem(TOKEN_KEY)
    throw new Error(body.error || `API request failed (${response.status})`)
  }
  return body
}

export async function apiLogin(email: string, password: string): Promise<void> {
  const result = await api<{ token: string }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
  sessionStorage.setItem(TOKEN_KEY, result.token)
}

export async function apiLogout(): Promise<void> {
  try { if (token()) await api<void>('/api/auth/logout', { method: 'POST' }, true) } finally { sessionStorage.removeItem(TOKEN_KEY) }
}

// A production single-service deployment serves the API from the same origin.
// An explicit VITE_API_BASE_URL remains available when the API is hosted elsewhere.
export function isApiConfigured() { return import.meta.env.DEV || Boolean(API_BASE) || !isSupabaseConfigured }
export function hasApiOwnerSession() { return isApiConfigured() && Boolean(token()) }

const requireSupabase = () => {
  if (!supabase) throw new Error('ยังไม่ได้ตั้งค่า Supabase ใน .env.local')
  return supabase
}
const LOCAL_DRAFT_KEY = 'kitten-studio-content-draft'
const LOCAL_PUBLISHED_KEY = 'kitten-studio-content-published'
const LOCAL_HISTORY_KEY = 'kitten-studio-content-history'
const LOCAL_REVISION_KEY = 'kitten-studio-content-revision'
const readLocal = (key: string): SiteContent | null => { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) as SiteContent : null }
const requireLocalOwner = () => { if (!isLocalOwnerSession()) throw new Error('กรุณาเข้าสู่ระบบเจ้าของก่อนจัดการเนื้อหา') }

export async function getPublishedContent(): Promise<SiteContent | null> {
  if (isApiConfigured() && !isSupabaseConfigured) {
    try { return await api<SiteContent>('/api/site-content') }
    catch (error) { if (error instanceof Error && error.message.includes('404')) return null; throw error }
  }
  if (!isSupabaseConfigured) return readLocal(LOCAL_PUBLISHED_KEY)
  const { data, error } = await requireSupabase().from('site_content_published').select('content').eq('id', 1).maybeSingle()
  if (error) throw error
  return data?.content as SiteContent | null
}

export async function getDraftContent(): Promise<SiteContent | null> {
  if (isApiConfigured() && !isSupabaseConfigured) return api<SiteContent | null>('/api/admin/draft', {}, true)
  if (!isSupabaseConfigured) { requireLocalOwner(); return readLocal(LOCAL_DRAFT_KEY) }
  const { data, error } = await requireSupabase().from('site_content_drafts').select('content').eq('id', 1).maybeSingle()
  if (error) throw error
  return data?.content as SiteContent | null
}

export async function saveDraftContent(content: SiteContent): Promise<void> {
  if (isApiConfigured() && !isSupabaseConfigured) { await api('/api/admin/draft', { method: 'PUT', body: JSON.stringify({ content }) }, true); return }
  if (!isSupabaseConfigured) { requireLocalOwner(); localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(content)); return }
  const client = requireSupabase()
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError) throw userError
  if (!userData.user) throw new Error('กรุณาเข้าสู่ระบบเจ้าของก่อนบันทึกฉบับร่าง')
  const { error } = await client.from('site_content_drafts').upsert({ id: 1, content, updated_by: userData.user.id, updated_at: new Date().toISOString() })
  if (error) throw error
}

export async function initializeDraftFromCurrentSite(): Promise<SiteContent> {
  const existing = await getDraftContent()
  if (existing) return existing
  const initial = await getPublishedContent()
  if (!initial) throw new Error('ยังไม่มีข้อมูลในฐานข้อมูล กรุณาเพิ่มเอกสารเนื้อหาเว็บไซต์ใน MongoDB ก่อน')
  await saveDraftContent(initial)
  return initial
}

export async function publishDraftContent(): Promise<number> {
  if (isApiConfigured() && !isSupabaseConfigured) return (await api<{ revision: number }>('/api/admin/publish', { method: 'POST' }, true)).revision
  if (!isSupabaseConfigured) {
    requireLocalOwner()
    const draft = readLocal(LOCAL_DRAFT_KEY)
    if (!draft) throw new Error('ไม่พบฉบับร่างให้เผยแพร่')
    const history = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) ?? '[]') as { content: SiteContent; revision: number; published_at: string }[]
    const current = readLocal(LOCAL_PUBLISHED_KEY)
    const currentRevision = Number(localStorage.getItem(LOCAL_REVISION_KEY) ?? 0)
    if (current) history.unshift({ content: current, revision: currentRevision, published_at: new Date().toISOString() })
    localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(history.slice(0, 10)))
    localStorage.setItem(LOCAL_REVISION_KEY, String(currentRevision + 1))
    localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify({ ...draft, packages: draft.packages.filter((item) => item.isPublished), addOns: draft.addOns.filter((item) => item.isPublished), otherServices: draft.otherServices.filter((item) => item.isPublished), portfolio: draft.portfolio.filter((item) => item.isPublished), faqs: draft.faqs.filter((item) => item.isPublished), promotions: draft.promotions.filter((item) => item.isPublished), reviews: draft.reviews.filter((item) => item.isPublished) }))
    return currentRevision + 1
  }
  const { data, error } = await requireSupabase().rpc('publish_site_content')
  if (error) throw error
  return Number(data)
}

export async function getPublishedHistory(): Promise<PublishedRevision[]> {
  if (isApiConfigured() && !isSupabaseConfigured) return api<PublishedRevision[]>('/api/admin/history', {}, true)
  if (!isSupabaseConfigured) { requireLocalOwner(); return (JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) ?? '[]') as { revision: number; published_at: string }[]).map(({ revision, published_at }) => ({ revision, published_at })) }
  const { data, error } = await requireSupabase().from('site_content_history').select('revision,published_at').order('revision', { ascending: false })
  if (error) throw error
  return (data ?? []) as PublishedRevision[]
}

export async function restorePublishedRevision(revision: number): Promise<number> {
  if (isApiConfigured() && !isSupabaseConfigured) return (await api<{ revision: number }>(`/api/admin/restore/${revision}`, { method: 'POST' }, true)).revision
  if (!isSupabaseConfigured) {
    requireLocalOwner()
    const history = JSON.parse(localStorage.getItem(LOCAL_HISTORY_KEY) ?? '[]') as { content: SiteContent; revision: number; published_at: string }[]
    const item = history.find((entry) => entry.revision === revision)
    if (!item) throw new Error('ไม่พบเวอร์ชันที่เลือก')
    localStorage.setItem(LOCAL_PUBLISHED_KEY, JSON.stringify(item.content)); localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(item.content))
    const nextRevision = Number(localStorage.getItem(LOCAL_REVISION_KEY) ?? 0) + 1
    localStorage.setItem(LOCAL_REVISION_KEY, String(nextRevision)); return nextRevision
  }
  const { data, error } = await requireSupabase().rpc('restore_site_content', { target_revision: revision })
  if (error) throw error
  return Number(data)
}

const coverBucket = 'portfolio-covers'
const maxCoverBytes = 8 * 1024 * 1024
const allowedCoverTypes = new Map([['image/jpeg', 'jpg'], ['image/png', 'png'], ['image/webp', 'webp']])
export function getPortfolioCoverUrl(path?: string): string | undefined {
  if (!path) return undefined
  if (/^(https?:\/\/|data:|\/api\/(media|videos)\/)/i.test(path)) return path.startsWith('/api/') && API_BASE ? `${API_BASE}${path}` : path
  return supabase?.storage.from(coverBucket).getPublicUrl(path).data.publicUrl ?? path
}

export async function uploadPortfolioCover(file: File, itemId: string): Promise<string> {
  const extension = allowedCoverTypes.get(file.type)
  if (!extension) throw new Error('รองรับภาพ JPG, PNG หรือ WebP เท่านั้น')
  if (file.size > maxCoverBytes) throw new Error('ภาพต้องมีขนาดไม่เกิน 8 MB')
  if (isApiConfigured() && !isSupabaseConfigured) {
    const dataUrl = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('อ่านไฟล์ภาพไม่สำเร็จ')); reader.readAsDataURL(file) })
    return dataUrl
  }
  if (!isSupabaseConfigured) {
    requireLocalOwner()
    if (file.size > 2 * 1024 * 1024) throw new Error('โหมดพื้นฐานจำกัดภาพไม่เกิน 2 MB เพื่อให้บันทึกในเบราว์เซอร์ได้')
    return await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = () => reject(new Error('อ่านไฟล์ภาพไม่สำเร็จ')); reader.readAsDataURL(file) })
  }
  const client = requireSupabase()
  const { data: userData, error: userError } = await client.auth.getUser()
  if (userError) throw userError
  if (!userData.user) throw new Error('กรุณาเข้าสู่ระบบเจ้าของก่อนอัปโหลดภาพ')
  const safeId = itemId.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 60) || 'portfolio'
  const path = `${userData.user.id}/${safeId}-${crypto.randomUUID()}.${extension}`
  const { error } = await client.storage.from(coverBucket).upload(path, file, { cacheControl: '31536000', contentType: file.type, upsert: false })
  if (error) throw error
  return path
}

const allowedVideoTypes = new Set(['video/mp4', 'video/webm', 'video/quicktime'])
export async function uploadPortfolioVideo(file: File, itemId: string): Promise<string> {
  if (!isApiConfigured() || isSupabaseConfigured) throw new Error('การอัปโหลดคลิปต้องใช้ MongoDB API')
  if (!allowedVideoTypes.has(file.type)) throw new Error('รองรับคลิป MP4, WebM หรือ MOV เท่านั้น')
  if (file.size > 100 * 1024 * 1024) throw new Error('คลิปต้องมีขนาดไม่เกิน 100 MB')
  const value = token()
  if (!value) throw new Error('กรุณาเข้าสู่ระบบเจ้าของก่อนอัปโหลดคลิป')
  const response = await fetch(`${API_PREFIX}/admin/videos/presign`, { method: 'POST', headers: { Authorization: `Bearer ${value}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ fileName: file.name, mimeType: file.type, size: file.size, itemId }) })
  const body = await response.json().catch(() => ({})) as { uploadUrl?: string; publicUrl?: string; error?: string }
  if (!response.ok || !body.uploadUrl || !body.publicUrl) throw new Error(body.error || `เตรียมอัปโหลดไม่สำเร็จ (${response.status})`)
  const upload = await fetch(body.uploadUrl, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file })
  if (!upload.ok) throw new Error(`ส่งคลิปไปยัง R2 ไม่สำเร็จ (${upload.status}) · ตรวจ CORS ของ R2 bucket`)
  return body.publicUrl
}

export async function migratePortfolioVideoToR2(videoPath: string, itemId: string): Promise<string> {
  const source = getPortfolioCoverUrl(videoPath)
  if (!source) throw new Error('ไม่พบคลิปเดิม')
  const response = await fetch(source)
  if (!response.ok) throw new Error(`อ่านคลิปเดิมไม่สำเร็จ (${response.status})`)
  const blob = await response.blob()
  const type = ['video/mp4', 'video/webm', 'video/quicktime'].includes(blob.type) ? blob.type : 'video/mp4'
  const extension = type === 'video/webm' ? 'webm' : type === 'video/quicktime' ? 'mov' : 'mp4'
  const file = new File([blob], `${itemId}.${extension}`, { type })
  return uploadPortfolioVideo(file, itemId)
}
