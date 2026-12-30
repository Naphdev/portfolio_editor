import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import type { SiteContent } from '../data/siteContent'
import { getDraftContent, getPublishedContent, hasApiOwnerSession, isApiConfigured } from '../lib/contentRepository'
import { isLocalOwnerSession, isSupabaseConfigured, supabase } from '../lib/supabase'

const configuredApiBase = String(import.meta.env.VITE_API_BASE_URL ?? '').trim().replace(/\/$/, '')
const apiEndpoint = import.meta.env.DEV ? '/api' : `${configuredApiBase}/api`

type SiteContentState = {
  content: SiteContent
  isPreview: boolean
  isLoading: boolean
  error: string
}

const SiteContentContext = createContext<SiteContentState | null>(null)

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const location = useLocation()
  const isAdminPath = location.pathname.startsWith('/admin')
  const [isPreview, setIsPreview] = useState(() => new URLSearchParams(location.search).get('preview') === 'draft')
  const [content, setContent] = useState<SiteContent>(null as unknown as SiteContent)
  const [isLoading, setIsLoading] = useState(isPreview || isSupabaseConfigured || isApiConfigured())
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isApiConfigured() || isSupabaseConfigured || isPreview || location.pathname.startsWith('/admin')) return
    let active = true
    const refresh = async () => {
      if (document.visibilityState === 'hidden') return
      try {
        const latest = await getPublishedContent()
        if (active && latest) { setContent(latest); setError('') }
      } catch (refreshError) {
        if (active) setError(refreshError instanceof Error ? refreshError.message : 'รีเฟรชข้อมูลไม่สำเร็จ')
      }
    }
    const interval = window.setInterval(() => void refresh(), 15000)
    document.addEventListener('visibilitychange', refresh)
    return () => { active = false; window.clearInterval(interval); document.removeEventListener('visibilitychange', refresh) }
  }, [isPreview, isAdminPath])

  useEffect(() => {
    if (location.pathname.startsWith('/admin')) setIsPreview(false)
    else if (new URLSearchParams(location.search).get('preview') === 'draft') setIsPreview(true)
  }, [isAdminPath, location.search])

  useEffect(() => {
    let active = true
    const load = async () => {
      setError('')
      if (isAdminPath) {
        if (active) setIsLoading(false)
        return
      }
      if (isPreview) {
        if (isApiConfigured()) {
          if (!hasApiOwnerSession()) { if (active) { setError('กรุณาเข้าสู่ระบบเจ้าของก่อนดูตัวอย่าง'); setIsLoading(false) }; return }
          try { const draft = await getDraftContent(); if (active && draft) setContent(draft); else if (active) setError('ยังไม่มีฉบับร่างให้ดูตัวอย่าง') }
          catch (loadError) { if (active) setError(loadError instanceof Error ? loadError.message : 'โหลดฉบับร่างไม่สำเร็จ') }
          if (active) setIsLoading(false)
          return
        }
        if (!supabase || !isSupabaseConfigured) {
          if (!isLocalOwnerSession()) { if (active) { setError('กรุณาเข้าสู่ระบบเจ้าของก่อนดูฉบับร่าง'); setIsLoading(false) }; return }
          try { const draft = await getDraftContent(); if (active && draft) setContent(draft); else if (active) setError('ยังไม่มีฉบับร่างให้ดู') }
          catch (loadError) { if (active) setError(loadError instanceof Error ? loadError.message : 'โหลดฉบับร่างไม่สำเร็จ') }
          if (active) setIsLoading(false)
          return
        }
        const { data: session } = await supabase.auth.getSession()
        if (!session.session) {
          if (active) { setError('กรุณาเข้าสู่ระบบเจ้าของก่อนดูตัวอย่าง'); setIsLoading(false) }
          return
        }
        const { data: owner, error: ownerError } = await supabase.rpc('is_site_owner')
        if (ownerError || !owner) {
          if (active) { setError('บัญชีนี้ไม่มีสิทธิ์ดูตัวอย่างฉบับร่าง'); setIsLoading(false) }
          return
        }
        try {
          const draft = await getDraftContent()
          if (!active) return
          if (draft) setContent(draft)
          else setError('ยังไม่มีฉบับร่างให้ดูตัวอย่าง')
        } catch (loadError) {
          if (active) setError(loadError instanceof Error ? loadError.message : 'โหลดฉบับร่างไม่สำเร็จ')
        }
        if (active) setIsLoading(false)
        return
      }

      if (isApiConfigured() && !isSupabaseConfigured) {
        try {
          const response = await fetch(`${apiEndpoint}/site-content`)
          if (!response.ok) throw new Error(response.status === 404 ? 'ยังไม่มีเนื้อหาใน MongoDB' : `โหลดเนื้อหาไม่สำเร็จ (HTTP ${response.status})`)
          const remoteContent = await response.json() as SiteContent
          if (active) setContent(remoteContent)
        } catch (loadError) {
          if (active) setError(loadError instanceof Error ? loadError.message : 'เชื่อมต่อ API ไม่สำเร็จ')
        }
        if (active) setIsLoading(false)
        return
      }
      if (!isSupabaseConfigured) {
        if (active) {
          setIsLoading(false)
        }
        return
      }
      try {
        const published = await getPublishedContent()
        if (active && published) setContent(published)
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : 'โหลดเนื้อหาเว็บไซต์ไม่สำเร็จ')
      }
      if (active) setIsLoading(false)
    }
    if (!content || isPreview) setIsLoading(isPreview || isSupabaseConfigured || isApiConfigured())
    void load()
    return () => { active = false }
  }, [isPreview, isAdminPath])

  const value = useMemo(() => ({ content, isPreview, isLoading, error }), [content, isPreview, isLoading, error])
  return <SiteContentContext.Provider value={value}>{children}</SiteContentContext.Provider>
}

export function useSiteContent() {
  const value = useContext(SiteContentContext)
  if (!value) throw new Error('useSiteContent must be used inside SiteContentProvider')
  return value
}
