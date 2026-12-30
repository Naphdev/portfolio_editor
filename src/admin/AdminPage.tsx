import { useEffect, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Archive, ArrowDown, ArrowLeft, ArrowUp, BadgeCheck, Check, ChevronRight, CircleAlert, Cloud, Eye, FilePlus2, LayoutDashboard, LoaderCircle, LogOut, Mail, Plus, Save, Send, Settings2, ShieldCheck, Trash2, Upload, X } from 'lucide-react'
import { siteColorThemes, type SiteColorThemeId, type SiteContent } from '../data/siteContent'
import { apiLogin, apiLogout, getDraftContent, getPublishedContent, getPublishedHistory, hasApiOwnerSession, initializeDraftFromCurrentSite, isApiConfigured, migratePortfolioVideoToR2, publishDraftContent, restorePublishedRevision, saveDraftContent, type PublishedRevision, uploadPortfolioVideo } from '../lib/contentRepository'
import { getPortfolioCoverUrl, uploadPortfolioCover } from '../lib/contentRepository'
import { isLocalAdminConfigured, isLocalOwnerSession, isSupabaseConfigured, signInLocalOwner, signOutLocalOwner, supabase } from '../lib/supabase'

type SectionKey = 'overview' | 'settings' | 'packages' | 'addOns' | 'otherServices' | 'portfolio' | 'faqs' | 'promotions' | 'reviews'
type SectionConfig = { key: Exclude<SectionKey, 'overview' | 'settings'>; label: string; description: string; fields: { key: string; label: string; type?: 'textarea' | 'number' | 'boolean' | 'json' | 'url' | 'date' | 'image' | 'video'; required?: boolean }[] }

const sections: SectionConfig[] = [
  { key: 'packages', label: 'แพ็กเกจและราคา', description: 'แพ็กเกจหลัก ราคา และสิ่งที่รวม', fields: [{ key: 'name', label: 'ชื่อแพ็กเกจ', required: true }, { key: 'duration', label: 'ระยะเวลาคลิป' }, { key: 'price.min', label: 'ราคาเริ่มต้น', type: 'number', required: true }, { key: 'price.max', label: 'ราคาสูงสุด', type: 'number', required: true }, { key: 'description', label: 'คำอธิบาย', type: 'textarea' }, { key: 'includes', label: 'สิ่งที่รวม (หนึ่งรายการต่อบรรทัด)', type: 'textarea' }, { key: 'featured', label: 'แสดงป้ายแพ็กเกจแนะนำ', type: 'boolean' }] },
  { key: 'addOns', label: 'บริการเสริม', description: 'บริการเพิ่มเติมและราคาตามแพ็กเกจ', fields: [{ key: 'name', label: 'ชื่อบริการเสริม', required: true }, { key: 'description', label: 'คำอธิบาย', type: 'textarea' }, { key: 'prices', label: 'ราคาแยกตามแพ็กเกจ (JSON)', type: 'json', required: true }] },
  { key: 'otherServices', label: 'บริการอื่น', description: 'บริการคิดคอนเทนต์และบริการนอกแพ็กเกจ', fields: [{ key: 'name', label: 'ชื่อบริการ', required: true }, { key: 'duration', label: 'ระยะเวลา/รูปแบบ' }, { key: 'price', label: 'ราคา (บาท)', type: 'number' }, { key: 'includes', label: 'สิ่งที่รวม (หนึ่งรายการต่อบรรทัด)', type: 'textarea' }, { key: 'note', label: 'หมายเหตุและเงื่อนไข', type: 'textarea' }] },
  { key: 'portfolio', label: 'ผลงาน', description: 'ตัวอย่างงาน วิดีโอ และภาพปก', fields: [{ key: 'title', label: 'ชื่อผลงาน', required: true }, { key: 'category', label: 'หมวดหมู่' }, { key: 'platform', label: 'แพลตฟอร์ม' }, { key: 'ratio', label: 'สัดส่วน (vertical / horizontal)' }, { key: 'tone', label: 'แนว/โทน' }, { key: 'description', label: 'คำอธิบาย', type: 'textarea' }, { key: 'videoUrl', label: 'ลิงก์วิดีโอ', type: 'url' }, { key: 'videoUrl', label: 'หรืออัปโหลดคลิปจากเครื่อง', type: 'video' }, { key: 'coverImagePath', label: 'ภาพปก', type: 'image' }, { key: 'featured', label: 'แสดงในผลงานเด่น', type: 'boolean' }] },
  { key: 'faqs', label: 'คำถามที่พบบ่อย', description: 'คำถามและคำตอบสำหรับลูกค้า', fields: [{ key: 'question', label: 'คำถาม', required: true }, { key: 'answer', label: 'คำตอบ', type: 'textarea', required: true }, { key: 'category', label: 'หมวดหมู่' }] },
  { key: 'promotions', label: 'โปรโมชัน', description: 'ส่วนลด ช่วงเวลา และเงื่อนไข', fields: [{ key: 'title', label: 'ชื่อโปรโมชัน', required: true }, { key: 'description', label: 'รายละเอียด', type: 'textarea' }, { key: 'discountText', label: 'ข้อความส่วนลด' }, { key: 'validFrom', label: 'เริ่มวันที่', type: 'date' }, { key: 'validUntil', label: 'สิ้นสุดวันที่', type: 'date' }, { key: 'conditions', label: 'เงื่อนไข (หนึ่งรายการต่อบรรทัด)', type: 'textarea' }, { key: 'ctaUrl', label: 'ลิงก์ปุ่ม', type: 'url' }] },
  { key: 'reviews', label: 'รีวิว', description: 'ข้อความรีวิวจากลูกค้า', fields: [{ key: 'customerName', label: 'ชื่อที่แสดง' }, { key: 'quote', label: 'ข้อความรีวิว', type: 'textarea', required: true }, { key: 'rating', label: 'คะแนน 1–5', type: 'number' }, { key: 'imagePath', label: 'ภาพรีวิว', type: 'image' }] },
]

function readPath(value: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((current, part) => current && typeof current === 'object' ? (current as Record<string, unknown>)[part] : undefined, value)
}

function writePath(value: Record<string, unknown>, path: string, next: unknown): Record<string, unknown> {
  const [head, ...tail] = path.split('.')
  if (!head) return value
  if (!tail.length) return { ...value, [head]: next }
  const child = value[head]
  return { ...value, [head]: writePath(child && typeof child === 'object' ? child as Record<string, unknown> : {}, tail.join('.'), next) }
}

function listsToText(value: unknown) {
  return Array.isArray(value) ? value.join('\n') : typeof value === 'string' ? value : ''
}

function ColorThemePicker({ value, onChange }: { value: SiteColorThemeId; onChange: (theme: SiteColorThemeId) => void }) {
  return <div className="admin-theme-picker"><div className="admin-theme-heading"><div><h2>ธีมสีเว็บไซต์</h2><p>เลือกชุดสีที่เข้ากับแบรนด์ แล้วบันทึกฉบับร่างเพื่อดูตัวอย่างก่อนเผยแพร่</p></div><span>4 THEMES</span></div><div className="admin-theme-options" role="radiogroup" aria-label="เลือกธีมสีเว็บไซต์">{siteColorThemes.map((theme) => <button key={theme.id} type="button" role="radio" aria-checked={value === theme.id} className={`admin-theme-card${value === theme.id ? ' selected' : ''}`} onClick={() => onChange(theme.id)} style={{ '--theme-preview-bg': theme.colors.background, '--theme-preview-surface': theme.colors.surface, '--theme-preview-accent': theme.colors.accent, '--theme-preview-primary': theme.colors.primary } as CSSProperties}><span className="admin-theme-preview"><span className="admin-theme-preview-mark"/><span className="admin-theme-preview-copy"><i/><i/><i/></span><span className="admin-theme-preview-button"/></span><span className="admin-theme-card-info"><span className="admin-theme-swatches"><i/><i/><i/></span><strong>{theme.name}</strong><small>{theme.description}</small></span><span className="admin-theme-selected">{value === theme.id ? <Check/> : null}</span></button>)}</div><p className="admin-theme-footnote">ธีมจะเปลี่ยนเมื่อเผยแพร่ และมีผลกับหน้าเว็บที่ลูกค้าเห็นเท่านั้น</p></div>
}

function isHttpUrl(value: string) {
  try { const url = new URL(value); return url.protocol === 'https:' || url.protocol === 'http:' } catch { return false }
}

function isValidVideoReference(value: string) {
  return value.startsWith('/api/videos/') || isHttpUrl(value)
}

function HeroImageField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [uploading, setUploading] = useState(false)
  const [notice, setNotice] = useState('')
  const imageUrl = getPortfolioCoverUrl(value)
  return <div className="admin-field wide">
    <span>รูปโปรไฟล์หน้าแรก</span>
    <small className="admin-field-hint">อัปโหลดภาพที่ต้องการแสดงแทนไอคอนกรรไกรใน Hero · JPG, PNG หรือ WebP ไม่เกิน 8 MB</small>
    {imageUrl && <div className="admin-image-preview hero-image-preview"><img src={imageUrl} alt="ตัวอย่างรูปโปรไฟล์หน้าแรก"/><span>ภาพจะแสดงเต็มในกรอบวงกลม</span></div>}
    <div className="admin-media-actions">
      <label className="admin-upload-button" aria-busy={uploading}>{uploading ? <LoaderCircle className="spin"/> : <Upload/>}{uploading ? 'กำลังอัปโหลดรูป...' : 'เลือกรูปจากเครื่อง'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={async (event) => {
        const input = event.currentTarget
        const file = input.files?.[0]
        if (!file) return
        setUploading(true)
        setNotice('')
        try { onChange(await uploadPortfolioCover(file, 'hero-image')); setNotice('อัปโหลดรูปแล้ว · บันทึกฉบับร่างและเผยแพร่เพื่อแสดงหน้าเว็บ') }
        catch (error) { setNotice(error instanceof Error ? error.message : 'อัปโหลดไม่สำเร็จ') }
        finally { setUploading(false); input.value = '' }
      }}/></label>
      {value && <button type="button" className="admin-media-remove" onClick={() => { onChange(''); setNotice('นำรูปออกจากฉบับร่างแล้ว · กดเผยแพร่เพื่ออัปเดตหน้าเว็บ') }}><Trash2/> ลบรูป</button>}
    </div>
    {notice && <small className="admin-upload-notice">{notice}</small>}
  </div>
}

function fieldValue(item: Record<string, unknown>, key: string, type?: SectionConfig['fields'][number]['type']): string | number {
  const value = readPath(item, key)
  if (type === 'textarea' && Array.isArray(value)) return listsToText(value)
  if (type === 'json') return JSON.stringify(value ?? {}, null, 2)
  if (typeof value === 'number') return value
  if (value == null) return ''
  return String(value)
}

export function AdminStatus({ children }: { children: ReactNode }) {
  return <div className="admin-status"><CircleAlert size={18}/>{children}</div>
}

function AuthCard({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const client = supabase
    if (isApiConfigured()) { if (hasApiOwnerSession()) onAuthenticated(); return }
    if (!client) { if (!isLocalAdminConfigured) return; if (isLocalOwnerSession()) onAuthenticated(); return }
    let active = true
    const check = async () => {
      const { data } = await client.auth.getSession()
      if (!active || !data.session) return
      const { data: owner, error: ownerError } = await client.rpc('is_site_owner')
      if (active && !ownerError && owner) onAuthenticated()
    }
    void check()
    return () => { active = false }
  }, [onAuthenticated])

  const sendLink = async (event: FormEvent) => {
    event.preventDefault()
    if (isApiConfigured()) {
      setBusy(true); setError('')
      try { await apiLogin(email, password); onAuthenticated() }
      catch (authError) { setError(authError instanceof Error ? authError.message : 'เข้าสู่ระบบไม่สำเร็จ') }
      finally { setBusy(false) }
      return
    }
    if (!isSupabaseConfigured) {
      if (!signInLocalOwner(email, password)) { setError('อีเมลหรือรหัสผ่านไม่ถูกต้อง หรือยังไม่ได้ตั้งค่าใน .env.local'); return }
      onAuthenticated(); return
    }
    const client = supabase
    if (!client) return
    setBusy(true); setError('')
    const { error: authError } = await client.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/admin/callback`, shouldCreateUser: false },
    })
    setBusy(false)
    if (authError) setError(authError.message)
    else setSent(true)
  }

  return <main className="admin-login-page"><section className="admin-login-card"><div className="admin-login-mark"><ShieldCheck/></div><span className="eyebrow">OWNER ACCESS</span><h1>เข้าสู่ระบบหลังบ้าน</h1><p>พื้นที่จัดการสำหรับเจ้าของร้านเท่านั้น {isSupabaseConfigured ? 'ส่งลิงก์เข้าใช้ไปยังอีเมลที่ได้รับอนุญาต' : 'กรอกอีเมลและรหัสผ่านเจ้าของ'}</p>
    {!isSupabaseConfigured && !isLocalAdminConfigured && !isApiConfigured() ? <AdminStatus>ยังไม่ได้ตั้งค่าระบบล็อกอิน · ตั้งค่า API URL หรือข้อมูลเจ้าของที่ server</AdminStatus> : sent ? <AdminStatus>ส่งลิงก์เข้าสู่ระบบแล้ว กรุณาตรวจอีเมลของคุณ และลิงก์จะพากลับมาที่หน้านี้</AdminStatus> : <form className="admin-login-form" onSubmit={sendLink}><label htmlFor="owner-email">อีเมลเจ้าของ</label><div className="admin-input-with-icon"><Mail size={18}/><input id="owner-email" type="email" required autoComplete="username" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)}/></div>{(!isSupabaseConfigured || isApiConfigured()) && <><label htmlFor="owner-password">รหัสผ่าน</label><input id="owner-password" type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)}/></>}{error && <p className="admin-error">{error}</p>}<button className="button button-primary" type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin"/> : <Send/>} {isSupabaseConfigured && !isApiConfigured() ? 'ส่งลิงก์เข้าสู่ระบบ' : 'เข้าสู่ระบบ'}</button></form>}
    <Link className="admin-back-link" to="/"><ArrowLeft/> กลับไปหน้าเว็บไซต์</Link>
  </section></main>
}

export function AdminLoginPage() {
  const [authorized, setAuthorized] = useState(false)
  const navigate = useNavigate()
  const onAuthenticated = useMemo(() => () => { setAuthorized(true); navigate('/admin', { replace: true }) }, [navigate])
  return authorized ? <main className="admin-loading"><LoaderCircle className="spin"/> กำลังเปิดหลังบ้าน...</main> : <AuthCard onAuthenticated={onAuthenticated}/>
}

export function AdminCallbackPage() {
  const [message, setMessage] = useState('กำลังตรวจสอบลิงก์เข้าสู่ระบบ...')
  const navigate = useNavigate()
  useEffect(() => {
    const client = supabase
    if (!client) { setMessage('โหมดอีเมลและรหัสผ่านไม่ต้องใช้หน้านี้'); return }
    let active = true
    void (async () => {
      const { data: session } = await client.auth.getSession()
      let hasSession = Boolean(session.session)
      let authError = null
      if (!hasSession) {
        const exchanged = await client.auth.exchangeCodeForSession(window.location.href)
        hasSession = Boolean(exchanged.data.session)
        authError = exchanged.error
      }
      if (!active) return
      if (authError || !hasSession) { setMessage('ลิงก์ไม่ถูกต้องหรือหมดอายุ กรุณาขอลิงก์ใหม่'); return }
      const { data: owner, error: ownerError } = await client.rpc('is_site_owner')
      if (!active) return
      if (ownerError || !owner) { await client.auth.signOut(); setMessage('อีเมลนี้ไม่มีสิทธิ์เข้าหลังบ้าน'); return }
      navigate('/admin', { replace: true })
    })()
    return () => { active = false }
  }, [navigate])
  return <main className="admin-loading"><LoaderCircle className="spin"/>{message}<Link to="/admin/login">กลับไปหน้าเข้าสู่ระบบ</Link></main>
}

function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction
  if (target < 0 || target >= items.length) return items
  const next = [...items]
  ;[next[index], next[target]] = [next[target], next[index]]
  return next.map((item, sortOrder) => item && typeof item === 'object' ? { ...item, sortOrder } as T : item)
}

function newItem(section: SectionConfig['key'], sortOrder: number): Record<string, unknown> {
  const id = `${section}-${crypto.randomUUID()}`
  const common = { id, isPublished: false, sortOrder }
  switch (section) {
    case 'packages': return { ...common, name: '', duration: '', price: { min: 0, max: 0 }, description: '', includes: [], featured: false }
    case 'addOns': return { ...common, name: '', description: '', prices: {} }
    case 'otherServices': return { ...common, name: '', duration: '', price: 0, includes: [], note: '' }
    case 'portfolio': return { ...common, title: '', category: 'Shorts/Reels/TikTok', platform: 'TikTok', ratio: 'vertical', tone: '', description: '', coverImagePath: '', videoUrl: '', videoStorage: 'external', featured: false }
    case 'faqs': return { ...common, question: '', answer: '', category: 'ทั่วไป' }
    case 'promotions': return { ...common, title: '', description: '', discountText: '', validFrom: '', validUntil: '', conditions: [], ctaUrl: '' }
    case 'reviews': return { ...common, customerName: '', quote: '', rating: 5, imagePath: '' }
  }
}

function ContentItemForm({ config, value, onChange }: { config: SectionConfig; value: Record<string, unknown>; onChange: (value: Record<string, unknown>) => void }) {
  const [uploading, setUploading] = useState(false)
  const [uploadNotice, setUploadNotice] = useState('')
  const update = (key: string, raw: string | boolean, type?: SectionConfig['fields'][number]['type']) => {
    let next: unknown = raw
    if (type === 'number') next = raw === '' ? 0 : Number(raw)
    if (type === 'textarea') next = String(raw).split('\n').map((line) => line.trim()).filter(Boolean)
    if (type === 'json') { try { next = JSON.parse(String(raw)) } catch { /* keep the text value until corrected */ } }
    onChange(writePath(value, key, next))
  }
  return <div className="admin-form-grid">{config.fields.map((field) => {
    const val = readPath(value, field.key)
    if (field.type === 'boolean') return <label className="admin-checkbox" key={field.key}><input type="checkbox" checked={Boolean(val)} onChange={(event) => update(field.key, event.target.checked, 'boolean')}/><span>{field.label}</span></label>
    if (field.type === 'image') {
      const imageUrl = getPortfolioCoverUrl(typeof val === 'string' ? val : undefined)
      return <div className="admin-field wide" key={field.key}><span>{field.label}</span>{imageUrl && <div className="admin-image-preview"><img src={imageUrl} alt="ตัวอย่างภาพ"/><span>{String(val)}</span></div>}<div className="admin-media-actions"><label className="admin-upload-button"><Upload/>{uploading ? 'กำลังอัปโหลด...' : 'เลือกภาพ JPG, PNG หรือ WebP (ไม่เกิน 8 MB)'}<input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; setUploading(true); setUploadNotice(''); try { const path = await uploadPortfolioCover(file, String(value.id ?? 'portfolio')); onChange(writePath(value, field.key, path)); setUploadNotice('อัปโหลดภาพแล้ว · บันทึกฉบับร่างเพื่อใช้งาน') } catch (error) { setUploadNotice(error instanceof Error ? error.message : 'อัปโหลดไม่สำเร็จ') } finally { setUploading(false); input.value = '' } }}/></label>{imageUrl && <button type="button" className="admin-media-remove" onClick={() => { onChange(writePath(value, field.key, '')); setUploadNotice('นำภาพออกจากฉบับร่างแล้ว · กดเผยแพร่เพื่ออัปเดตหน้าเว็บ') }}><Trash2/> ลบภาพ</button>}</div>{uploadNotice && <small className="admin-upload-notice">{uploadNotice}</small>}</div>
    }
    if (field.type === 'video') {
      const videoUrl = typeof val === 'string' ? val : ''
      return <div className="admin-field wide" key={`${field.key}-upload`}><span>{field.label}</span>{videoUrl && <div className="admin-video-preview"><video src={videoUrl.startsWith('/api/videos/') ? `${String(import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '')}${videoUrl}` : videoUrl} controls preload="metadata"/><small>{videoUrl}</small></div>}<div className="admin-media-actions"><label className="admin-upload-button"><Upload/>{uploading ? 'กำลังอัปโหลดไป MongoDB...' : 'เลือกคลิป MP4, WebM หรือ MOV (ไม่เกิน 100 MB)'}<input type="file" accept="video/mp4,video/webm,video/quicktime" disabled={uploading} onChange={async (event) => { const input = event.currentTarget; const file = input.files?.[0]; if (!file) return; setUploading(true); setUploadNotice(''); try { const url = await uploadPortfolioVideo(file, String(value.id ?? 'portfolio')); onChange({ ...writePath(value, field.key, url), videoStorage: 'gridfs' }); setUploadNotice('อัปโหลดคลิปไป MongoDB แล้ว · บันทึกฉบับร่างเพื่อใช้งาน') } catch (error) { setUploadNotice(error instanceof Error ? error.message : 'อัปโหลดไม่สำเร็จ') } finally { setUploading(false); input.value = '' } }}/></label>{videoUrl.startsWith('/api/videos/') && <button type="button" className="admin-upload-button" disabled={uploading} onClick={async () => { setUploading(true); setUploadNotice('กำลังย้ายคลิปจาก MongoDB ไป R2...'); try { const url = await migratePortfolioVideoToR2(videoUrl, String(value.id ?? 'portfolio')); onChange({ ...writePath(value, field.key, url), videoStorage: 'r2' }); setUploadNotice('ย้ายคลิปไป R2 แล้ว · บันทึกฉบับร่างและเผยแพร่') } catch (error) { setUploadNotice(error instanceof Error ? error.message : 'ย้ายคลิปไม่สำเร็จ') } finally { setUploading(false) } }}><Upload/> ย้ายคลิปเดิมไป R2</button>}{videoUrl && <button type="button" className="admin-media-remove" onClick={() => { onChange({ ...writePath(value, field.key, ''), videoStorage: 'external' }); setUploadNotice('นำคลิปออกจากฉบับร่างแล้ว · กดเผยแพร่เพื่ออัปเดตหน้าเว็บ') }}><Trash2/> ลบคลิป</button>}</div>{uploadNotice && <small className="admin-upload-notice">{uploadNotice}</small>}</div>
    }
    const controlValue = fieldValue(value, field.key, field.type)
    return <label className={`admin-field${field.type === 'textarea' || field.type === 'json' ? ' wide' : ''}`} key={field.key}><span>{field.label}{field.required && <b> *</b>}</span>{field.type === 'textarea' || field.type === 'json' ? <textarea required={field.required} rows={field.type === 'json' ? 5 : 3} value={String(controlValue)} onChange={(event) => update(field.key, event.target.value, field.type)} spellCheck={field.type !== 'json'}/> : <input required={field.required} type={field.type === 'number' ? 'number' : field.type === 'date' ? 'date' : field.type === 'url' ? 'url' : 'text'} min={field.type === 'number' ? 0 : undefined} value={controlValue} onChange={(event) => update(field.key, event.target.value, field.type)}/>}</label>
  })}</div>
}

function OwnerWorkspace() {
  const [content, setContent] = useState<SiteContent | null>(null)
  const [saved, setSaved] = useState(false)
  const [section, setSection] = useState<SectionKey>('overview')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [history, setHistory] = useState<PublishedRevision[]>([])
  const [showAllHistory, setShowAllHistory] = useState(false)
  const [confirmation, setConfirmation] = useState<{ title: string; message: string; confirmLabel: string; danger?: boolean; onConfirm: () => Promise<void> | void } | null>(null)
  const navigate = useNavigate()

  useEffect(() => {
    if (!confirmation) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' && !busy) setConfirmation(null) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [confirmation, busy])

  useEffect(() => {
    let active = true
    void getDraftContent().then(async (draft) => {
      const initial = draft ?? await initializeDraftFromCurrentSite()
      if (active) { setContent(initial); setSaved(true) }
    }).catch((error: unknown) => { if (active) setNotice(error instanceof Error ? error.message : 'โหลดฉบับร่างไม่สำเร็จ') })
    return () => { active = false }
  }, [])

  const refreshHistory = async () => {
    try { setHistory(await getPublishedHistory()) } catch { setHistory([]) }
  }

  useEffect(() => { void refreshHistory() }, [])

  const updateCollection = <K extends keyof SiteContent>(key: K, items: SiteContent[K]) => {
    setContent((current) => current ? { ...current, [key]: items } : current)
    setSaved(false)
  }

  const updateSetting = (key: keyof SiteContent['settings'], value: string) => {
    setContent((current) => current ? { ...current, settings: { ...current.settings, [key]: value } as SiteContent['settings'] } : current)
    setSaved(false)
  }

  const save = async () => {
    if (!content) return
    setBusy(true); setNotice('')
    try { await saveDraftContent(content); setSaved(true); setNotice('บันทึกฉบับร่างแล้ว') }
    catch (error) { setNotice(error instanceof Error ? error.message : 'บันทึกไม่สำเร็จ') }
    finally { setBusy(false) }
  }

  const publish = async () => {
    if (!content) return
    const hasUnpublishedRequired = sections.some(({ key, fields }) => (content[key] as unknown as Record<string, unknown>[]).some((item) => Boolean(item.isPublished) && fields.some((field) => field.required && !String(readPath(item, field.key) ?? '').trim())))
    if (hasUnpublishedRequired) { setNotice('มีรายการที่เปิดเผยแพร่แต่ยังกรอกข้อมูลจำเป็นไม่ครบ'); return }
    const badPackagePrice = content.packages.some((item) => item.isPublished && (!Number.isFinite(item.price.min) || !Number.isFinite(item.price.max) || item.price.min < 0 || item.price.max < item.price.min))
    const badAddOnPrice = content.addOns.some((item) => item.isPublished && (typeof item.prices !== 'object' || item.prices === null || Object.values(item.prices).some((price) => !Number.isFinite(price) || price < 0)))
    const badReviewRating = content.reviews.some((item) => item.isPublished && (!Number.isInteger(item.rating) || item.rating < 1 || item.rating > 5))
    const invalidLine = !isHttpUrl(content.settings.lineUrl)
    const invalidTikTok = content.settings.tiktokUrl !== '' && !isHttpUrl(content.settings.tiktokUrl)
    const invalidPortfolioVideo = content.portfolio.some((item) => item.isPublished && Boolean(item.videoUrl) && !isValidVideoReference(item.videoUrl ?? ''))
    const invalidPromotionLink = content.promotions.some((item) => item.isPublished && item.ctaUrl !== '' && !isHttpUrl(item.ctaUrl))
    const badQueueStatus = !['open', 'limited', 'closed'].includes(content.settings.queueStatus)
    if (badPackagePrice) { setNotice('ราคาแพ็กเกจไม่ถูกต้อง: ตรวจว่าราคาเป็นตัวเลขตั้งแต่ 0 ขึ้นไป และราคาสูงสุดไม่น้อยกว่าราคาเริ่มต้น'); return }
    if (badAddOnPrice) { setNotice('ราคาบริการเสริมไม่ถูกต้อง: ตรวจรูปแบบ JSON และให้ราคาทุกค่าเป็นตัวเลขตั้งแต่ 0 ขึ้นไป'); return }
    if (badReviewRating) { setNotice('คะแนนรีวิวไม่ถูกต้อง: ใช้จำนวนเต็มตั้งแต่ 1 ถึง 5'); return }
    if (invalidLine) { setNotice('ลิงก์ LINE ไม่ถูกต้อง: ใส่ URL ที่ขึ้นต้นด้วย https:// หรือ http://'); return }
    if (invalidTikTok) { setNotice('ลิงก์ TikTok ไม่ถูกต้อง: ใส่ URL ที่ขึ้นต้นด้วย https:// หรือ http:// หรือเว้นว่าง'); return }
    if (invalidPortfolioVideo) { setNotice('ลิงก์วิดีโอในผลงานไม่ถูกต้อง: ใส่ URL http(s) หรืออัปโหลดคลิปผ่านปุ่มเลือกไฟล์'); return }
    if (invalidPromotionLink) { setNotice('ลิงก์ปุ่มโปรโมชันไม่ถูกต้อง: ใส่ URL http(s) หรือเว้นว่าง'); return }
    if (badQueueStatus) { setNotice('สถานะคิวไม่ถูกต้อง: เลือกเปิดรับงาน, รับงานจำนวนจำกัด หรือปิดรับงาน'); return }
    setConfirmation({ title: 'เผยแพร่เนื้อหาเว็บไซต์?', message: 'เนื้อหาที่เผยแพร่จะปรากฏให้ลูกค้าทุกคนเห็น คุณสามารถแก้ไขและเผยแพร่เวอร์ชันใหม่ได้ภายหลัง', confirmLabel: 'ยืนยันเผยแพร่', onConfirm: async () => {
      setBusy(true); setNotice('')
      try {
        await saveDraftContent(content)
        const revision = await publishDraftContent()
        const published = await getPublishedContent()
        if (published && isApiConfigured()) setContent(published)
        setSaved(true); setNotice(`เผยแพร่แล้ว · เวอร์ชัน ${revision}`)
        await refreshHistory()
      } catch (error) { setNotice(error instanceof Error ? error.message : 'เผยแพร่ไม่สำเร็จ') }
      finally { setBusy(false) }
    } })
  }

  const openPreview = async () => {
    if (!saved && content) {
      setBusy(true)
      try { await saveDraftContent(content); setSaved(true) }
      catch (error) { setNotice(error instanceof Error ? error.message : 'บันทึกฉบับร่างไม่สำเร็จ'); setBusy(false); return }
      setBusy(false)
    }
    navigate('/?preview=draft')
  }

  const restoreVersion = async (revision: number, publishedAt: string) => {
    const dateLabel = new Date(publishedAt).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
    setConfirmation({ title: `ย้อนกลับไปเวอร์ชัน ${revision}?`, message: `กำลังเลือกเวอร์ชัน ${revision} ที่เผยแพร่เมื่อ ${dateLabel} หน้าเว็บลูกค้าจะใช้เนื้อหาจากเวอร์ชันนี้ และระบบจะบันทึกเป็นเวอร์ชันเผยแพร่ใหม่`, confirmLabel: 'ยืนยันย้อนกลับ', danger: true, onConfirm: async () => {
      setBusy(true); setNotice('')
      try { const nextRevision = await restorePublishedRevision(revision); const published = await getPublishedContent(); if (published) setContent(published); setNotice(`ย้อนกลับและเผยแพร่แล้ว · เวอร์ชัน ${nextRevision}`); await refreshHistory() }
      catch (error) { setNotice(error instanceof Error ? error.message : 'ย้อนกลับไม่สำเร็จ') }
      finally { setBusy(false) }
    } })
  }

  const confirmAndRun = async () => {
    if (!confirmation || busy) return
    const action = confirmation.onConfirm
    setConfirmation(null)
    await action()
  }

  const signOut = async () => { await apiLogout(); await supabase?.auth.signOut(); signOutLocalOwner(); navigate('/admin/login', { replace: true }) }
  const activeConfig = section !== 'overview' && section !== 'settings' ? sections.find(({ key }) => key === section) : undefined
  const items = activeConfig && content ? content[activeConfig.key] as unknown as Record<string, unknown>[] : []
  const setItems = (next: Record<string, unknown>[]) => activeConfig && updateCollection(activeConfig.key, next as unknown as SiteContent[typeof activeConfig.key])

  if (!content && !notice) return <main className="admin-loading"><LoaderCircle className="spin"/> กำลังโหลดฉบับร่าง...</main>
  if (!content) return <main className="admin-login-page"><section className="admin-login-card"><AdminStatus>{notice}</AdminStatus><Link to="/admin/login">กลับเข้าสู่ระบบ</Link></section></main>

  return <main className="admin-page"><header className="admin-topbar"><Link className="brand" to="/"><span className="brand-mark"><Settings2/></span><span><strong>Studio Admin</strong><small>OWNER WORKSPACE</small></span></Link><div className="admin-top-actions"><span className={`admin-save-indicator${saved ? ' saved' : ''}`}>{saved ? <Check/> : <Cloud/>}{saved ? 'บันทึกแล้ว' : 'ยังไม่บันทึก'}</span><button className="admin-preview-toggle" onClick={() => void openPreview()} disabled={busy}><Eye/> ดูตัวอย่าง</button><button className="admin-logout" onClick={signOut}><LogOut/> ออกจากระบบ</button></div></header>
    {!isSupabaseConfigured && !isApiConfigured() && <div className="admin-notice"><CircleAlert/> โหมดพื้นฐาน: ข้อมูลและภาพเก็บในเบราว์เซอร์นี้เท่านั้น การล็อกอินนี้เหมาะกับการทดลองบนเครื่อง ไม่ควรใช้ป้องกันเว็บสาธารณะ</div>}
    <div className="admin-layout"><aside className="admin-sidebar"><div className="admin-sidebar-label">จัดการเว็บไซต์</div><button className={section === 'overview' ? 'active' : ''} onClick={() => setSection('overview')}><LayoutDashboard/> ภาพรวม</button><button className={section === 'settings' ? 'active' : ''} onClick={() => setSection('settings')}><Settings2/> ข้อมูลเว็บไซต์</button><div className="admin-sidebar-label">เนื้อหา</div>{sections.map(({ key, label }) => <button key={key} className={section === key ? 'active' : ''} onClick={() => { setSection(key); setSelectedIndex(0) }}><ChevronRight/> {label}<small>{(content[key] as unknown[]).length}</small></button>)}</aside>
      <section className="admin-workspace"><div className="admin-page-heading"><div><span className="eyebrow">CONTENT MANAGEMENT</span><h1>{section === 'overview' ? 'ภาพรวมเว็บไซต์' : section === 'settings' ? 'ข้อมูลเว็บไซต์' : activeConfig?.label}</h1><p>{section === 'overview' ? 'แก้ไขและจัดการเนื้อหาที่จะแสดงบนหน้าเว็บไซต์' : section === 'settings' ? 'ข้อความแบรนด์ ช่องทางติดต่อ และสถานะคิว' : activeConfig?.description}</p></div><div className="admin-publish-actions"><button className="button button-outline" onClick={save} disabled={busy || saved}>{busy ? <LoaderCircle className="spin"/> : <Save/>}{busy ? 'กำลังบันทึก...' : 'บันทึกฉบับร่าง'}</button><button className="button button-primary" onClick={publish} disabled={busy}>{busy ? <LoaderCircle className="spin"/> : <Send/>}{busy ? 'กำลังเผยแพร่...' : 'เผยแพร่'}</button></div></div>
        {notice && <div className={`admin-notice${notice.includes('ไม่สำเร็จ') || notice.includes('ไม่ครบ') ? ' error' : ''}`}><BadgeCheck/>{notice}<button onClick={() => setNotice('')} aria-label="ปิดข้อความ"><X/></button></div>}
        {section === 'overview' && <div className="admin-overview"><article className="admin-welcome-card"><span className="admin-overview-icon"><LayoutDashboard/></span><div><h2>จัดการเนื้อหาในที่เดียว</h2><p>แก้ไขข้อมูลแล้วกดบันทึกฉบับร่าง จากนั้นตรวจให้ครบก่อนเผยแพร่ให้ลูกค้า</p></div><span className="admin-preview-badge">DRAFT</span></article><div className="admin-stat-grid">{sections.map(({ key, label }) => <button key={key} className="admin-stat-card" onClick={() => setSection(key)}><span>{label}</span><strong>{content[key].length}</strong><small>รายการ</small><ChevronRight/></button>)}</div><div className="admin-checklist"><h2><ShieldCheck/> ขั้นตอนก่อนเผยแพร่</h2><p><Check/> ตรวจข้อความและราคา</p><p><Check/> ซ่อนรายการที่ยังไม่พร้อม</p><p><Check/> ตรวจตัวอย่างหน้าเว็บก่อนกดเผยแพร่</p></div><div className="admin-history-panel"><div className="admin-history-heading"><h2><Cloud/> ประวัติเวอร์ชันที่เผยแพร่ <span className="admin-history-count">{history.length}</span></h2><p>เก็บย้อนหลังสูงสุด 20 เวอร์ชัน · ใช้กู้คืนเมื่อต้องการ</p></div>{history.length ? <><div className="admin-history-list">{(showAllHistory ? history : history.slice(0, 3)).map((version) => <div className="admin-history-row" key={version.revision}><span><strong>เวอร์ชัน {version.revision}{version.revision === history[0]?.revision ? <em>ล่าสุด</em> : null}</strong><small>{new Date(version.published_at).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })}</small></span><button className="admin-archive-button" disabled={busy} onClick={() => void restoreVersion(version.revision, version.published_at)}><ArrowLeft/> ย้อนกลับ</button></div>)}</div>{history.length > 3 && <button className="admin-history-toggle" type="button" onClick={() => setShowAllHistory((value) => !value)}>{showAllHistory ? 'ย่อรายการ' : `ดูประวัติทั้งหมด (${history.length})`}<ChevronRight className={showAllHistory ? 'rotated' : ''}/></button>}</> : <p className="admin-history-empty">ยังไม่มีเวอร์ชันก่อนหน้า · ระบบจะเริ่มเก็บเมื่อเผยแพร่ครั้งถัดไป</p>}</div></div>}
        {section === 'settings' && <div className="admin-panel"><div className="admin-form-grid"><ColorThemePicker value={content.settings.colorTheme ?? 'rose'} onChange={(theme) => updateSetting('colorTheme', theme)}/><HeroImageField value={content.settings.heroImagePath ?? ''} onChange={(value) => updateSetting('heroImagePath', value)}/>{(Object.keys(content.settings).filter((key) => key !== 'colorTheme' && key !== 'heroImagePath') as (keyof SiteContent['settings'])[]).map((key) => <label className={`admin-field${key === 'queueMessage' ? ' wide' : ''}`} key={key}><span>{({ brandName: 'ชื่อแบรนด์', tagline: 'คำโปรยสั้น', heroKicker: 'ป้ายเหนือหัวข้อหน้าแรก', heroTitle: 'หัวข้อหน้าแรก', heroDescription: 'คำอธิบายหน้าแรก', heroImagePath: 'รูปโปรไฟล์หน้าแรก', lineId: 'LINE ID', lineUrl: 'ลิงก์ LINE', tiktokUrl: 'ลิงก์ TikTok', queueStatus: 'สถานะคิว', queueMessage: 'ข้อความที่ลูกค้าเห็นคู่กับสถานะ', footerDescription: 'คำอธิบายท้ายเว็บ' } as Record<keyof SiteContent['settings'], string>)[key]}</span>{key === 'queueStatus' ? <select className="admin-select" value={content.settings.queueStatus} onChange={(event) => updateSetting(key, event.target.value as SiteContent['settings']['queueStatus'])}><option value="open">เปิดรับงาน</option><option value="limited">รับงานจำนวนจำกัด</option><option value="closed">ปิดรับงาน</option></select> : key === 'queueMessage' ? <><textarea rows={2} maxLength={120} placeholder={content.settings.queueStatus === 'open' ? 'เช่น คิวว่าง พร้อมเริ่มงานทันที' : content.settings.queueStatus === 'limited' ? 'เช่น เหลือคิวว่าง 2 งานในเดือนนี้' : 'เช่น ปิดรับคิวชั่วคราว เปิดอีกครั้งเดือนหน้า'} value={content.settings.queueMessage} onChange={(event) => updateSetting(key, event.target.value)}/><small className="admin-field-hint">{content.settings.queueStatus === 'open' ? 'แนะนำ: แจ้งเวลาส่งงานหรือช่วงเวลาที่รับงาน' : content.settings.queueStatus === 'limited' ? 'แนะนำ: ระบุจำนวนคิวที่เหลือหรือวันปิดรับ' : 'แนะนำ: ระบุวันที่คาดว่าจะเปิดรับอีกครั้ง'}</small><div className={`queue-preview queue-${content.settings.queueStatus}`}><span className="status-dot"/><span><strong>{content.settings.queueStatus === 'open' ? 'เปิดรับงาน' : content.settings.queueStatus === 'limited' ? 'รับงานจำนวนจำกัด' : 'ปิดรับงาน'}</strong><small>{content.settings.queueMessage || 'ตัวอย่างข้อความสถานะจะแสดงที่นี่'}</small></span></div></> : <input value={content.settings[key]} onChange={(event) => updateSetting(key, event.target.value)}/>}</label>)}</div></div>}
        {activeConfig && <div className="admin-content-editor"><aside className="admin-item-list"><div className="admin-list-heading"><strong>รายการ ({items.length})</strong><button className="admin-add-button" onClick={() => { setItems([...items, newItem(activeConfig.key, items.length)]); setSelectedIndex(items.length) }}><Plus/> เพิ่มรายการ</button></div>{items.map((item, index) => <button className={`admin-item-row${selectedIndex === index ? ' active' : ''}`} key={String(item.id)} onClick={() => setSelectedIndex(index)}><span className="admin-item-index">{String(index + 1).padStart(2, '0')}</span><span><strong>{String(item.name ?? item.title ?? item.question ?? item.customerName ?? 'รายการใหม่')}</strong><small>{item.isPublished ? 'เผยแพร่' : 'ซ่อนอยู่'}</small></span><ChevronRight/></button>)}{!items.length && <p className="admin-list-empty">ยังไม่มีรายการ เริ่มเพิ่มรายการแรกได้เลย</p>}</aside>
          <div className="admin-panel admin-item-editor">{items.length && items[selectedIndex] ? <><div className="admin-editor-heading"><div><span className="eyebrow">EDIT ITEM</span><h2>{String(items[selectedIndex].name ?? items[selectedIndex].title ?? items[selectedIndex].question ?? items[selectedIndex].customerName ?? 'รายการใหม่')}</h2></div><div className="admin-reorder"><button title="เลื่อนขึ้น" aria-label="เลื่อนขึ้น" disabled={selectedIndex === 0} onClick={() => { setItems(moveItem(items, selectedIndex, -1)); setSelectedIndex(selectedIndex - 1) }}><ArrowUp/></button><button title="เลื่อนลง" aria-label="เลื่อนลง" disabled={selectedIndex === items.length - 1} onClick={() => { setItems(moveItem(items, selectedIndex, 1)); setSelectedIndex(selectedIndex + 1) }}><ArrowDown/></button></div></div><ContentItemForm config={activeConfig} value={items[selectedIndex]} onChange={(value) => setItems(items.map((item, index) => index === selectedIndex ? value : item))}/><div className="admin-editor-footer"><label className="admin-checkbox"><input type="checkbox" checked={Boolean(items[selectedIndex].isPublished)} onChange={(event) => setItems(items.map((item, index) => index === selectedIndex ? { ...item, isPublished: event.target.checked } : item))}/><span>แสดงบนเว็บไซต์</span></label><button className="admin-archive-button" onClick={() => setConfirmation({ title: 'เก็บรายการเข้าคลัง?', message: 'รายการนี้จะถูกซ่อนจากหน้าเว็บลูกค้า แต่ยังเก็บไว้ในหลังบ้านและฐานข้อมูล', confirmLabel: 'เก็บเข้าคลัง', onConfirm: () => { setItems(items.map((item, index) => index === selectedIndex ? { ...item, isPublished: false } : item)); setNotice('เก็บรายการเข้าคลังแล้ว') } })}><Archive/> เก็บเข้าคลัง</button><button className="admin-delete-button" onClick={() => setConfirmation({ title: 'ลบรายการนี้ถาวร?', message: 'รายการจะถูกนำออกจากฉบับร่าง เมื่อบันทึกและเผยแพร่แล้วลูกค้าจะไม่เห็นรายการนี้', confirmLabel: 'ลบรายการ', danger: true, onConfirm: () => { const next = items.filter((_, index) => index !== selectedIndex); setItems(next); setSelectedIndex(Math.max(0, next.length - 1)) } })}><Trash2/> ลบถาวร</button></div></> : <div className="admin-empty-editor"><FilePlus2/><h2>เลือกรายการที่ต้องการแก้ไข</h2><p>หรือเพิ่มรายการใหม่จากปุ่มทางซ้าย</p></div>}</div></div>}
        <div className="admin-footer-actions"><span>{busy ? 'กำลังดำเนินการ กรุณารอสักครู่' : saved ? 'ฉบับร่างล่าสุดบันทึกไว้แล้ว' : 'มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก'}</span><div><button className="button button-outline" onClick={save} disabled={busy || saved}>{busy ? <LoaderCircle className="spin"/> : <Save/>}{busy ? 'กำลังบันทึก...' : 'บันทึกฉบับร่าง'}</button><button className="button button-primary" onClick={publish} disabled={busy}>{busy ? <LoaderCircle className="spin"/> : <Send/>}{busy ? 'กำลังเผยแพร่...' : 'เผยแพร่'}</button></div></div>
      </section>
    </div>
    {confirmation && <div className="admin-confirm-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setConfirmation(null) }}><section className="admin-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="admin-confirm-title" aria-describedby="admin-confirm-message"><button className="admin-confirm-close" type="button" onClick={() => setConfirmation(null)} aria-label="ปิดหน้าต่าง" disabled={busy}><X/></button><span className={`admin-confirm-icon${confirmation.danger ? ' danger' : ''}`}>{confirmation.danger ? <CircleAlert/> : <ShieldCheck/>}</span><span className="eyebrow">ยืนยันการดำเนินการ</span><h2 id="admin-confirm-title">{confirmation.title}</h2><p id="admin-confirm-message">{confirmation.message}</p><div className="admin-confirm-actions"><button type="button" className="button button-outline" onClick={() => setConfirmation(null)} disabled={busy}>ยกเลิก</button><button type="button" className={`button${confirmation.danger ? ' admin-confirm-danger' : ' button-primary'}`} onClick={() => void confirmAndRun()} disabled={busy}>{busy ? <LoaderCircle className="spin"/> : confirmation.danger ? <Trash2/> : <Check/>}{confirmation.confirmLabel}</button></div></section></div>}
  </main>
}

export default function AdminPage() {
  const [auth, setAuth] = useState<'loading' | 'owner' | 'guest' | 'denied'>('loading')
  const navigate = useNavigate()
  const verifyOwner = useMemo(() => async () => {
    if (isApiConfigured()) { setAuth(hasApiOwnerSession() ? 'owner' : 'guest'); return }
    if (!isSupabaseConfigured || !supabase) { setAuth(!isLocalAdminConfigured ? 'guest' : isLocalOwnerSession() ? 'owner' : 'guest'); return }
    const { data: session } = await supabase.auth.getSession()
    if (!session.session) { setAuth('guest'); return }
    const { data, error } = await supabase.rpc('is_site_owner')
    setAuth(error ? 'denied' : data ? 'owner' : 'denied')
  }, [])

  useEffect(() => { void verifyOwner() }, [verifyOwner])

  if (auth === 'loading') return <main className="admin-loading"><LoaderCircle className="spin"/> ตรวจสอบสิทธิ์...</main>
  if (auth === 'guest') return <Navigate to="/admin/login" replace/>
  if (auth === 'denied') return <main className="admin-login-page"><section className="admin-login-card"><AdminStatus>บัญชีนี้ไม่มีสิทธิ์จัดการเว็บไซต์ กรุณาใช้บัญชีเจ้าของที่ตั้งค่าไว้</AdminStatus><button className="button button-outline" onClick={async () => { await supabase?.auth.signOut(); navigate('/admin/login', { replace: true }) }}><LogOut/> ออกจากระบบ</button></section></main>
  return <OwnerWorkspace/>
}
