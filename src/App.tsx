import { useEffect, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { formatPrice } from './data/services'
import { calculateEstimate, createClip, formatBaht, type OrderClip } from './data/estimate'
import { useSiteContent, SiteContentProvider } from './context/SiteContentContext'
import type { ManagedPortfolioItem } from './data/siteContent'
import { getPortfolioCoverUrl } from './lib/contentRepository'
import { ArrowLeft, ArrowRight, BadgeCheck, Calculator, Check, ChevronDown, CircleHelp, Clock3, Copy, Eye, Heart, House, MessageCircle, Music2, Pause, Play, Scissors, Sparkles, Speaker, Star, Video, VolumeX, X, Image, Clapperboard, Upload, FileText, CalendarDays, CircleCheck, ListFilter, Tag, GalleryVerticalEnd, RectangleHorizontal, Trash, ArrowUpRight, Palette, Film, Plus, MoreHorizontal } from 'lucide-react'
import AdminPage, { AdminCallbackPage, AdminLoginPage, AdminStatus } from './admin/AdminPage'
import { BrandIcon } from './components/BrandIcon'

const pages = [
  { path: '/', label: 'หน้าแรก', title: 'ร้านตัดต่อวิดีโอ', Icon: House },
  { path: '/portfolio', label: 'ผลงาน', title: 'ผลงานตัดต่อ', Icon: Video },
  { path: '/services', label: 'บริการและราคา', title: 'บริการและราคา', Icon: Scissors },
  { path: '/calculator', label: 'คิดราคา', title: 'เครื่องคิดราคา', Icon: Calculator },
  { path: '/contact', label: 'ติดต่อเรา', title: 'ติดต่อและสั่งงาน', Icon: MessageCircle },
  { path: '/faq', label: 'คำถามที่พบบ่อย', title: 'คำถามที่พบบ่อย', Icon: CircleHelp },
  { path: '/promotions', label: 'โปรโมชั่น', title: 'โปรโมชั่น', Icon: Tag },
  { path: '/reviews', label: 'รีวิว', title: 'รีวิวจากลูกค้า', Icon: Heart },
]

const secondaryPages = [
  { path: '/reviews', label: 'รีวิว', title: 'รีวิวจากลูกค้า' },
  { path: '/promotions', label: 'โปรโมชั่น', title: 'โปรโมชั่นพิเศษ' },
  { path: '/faq', label: 'คำถามที่พบบ่อย', title: 'คำถามที่พบบ่อย' },
]

const desktopNavPages = pages.filter(({ path }) => ['/', '/portfolio', '/services', '/contact'].includes(path))
const mobileNavPages = pages.filter(({ path }) => ['/', '/portfolio', '/services', '/calculator'].includes(path))
const moreNavPages = pages.filter(({ path }) => ['/contact', '/faq', '/promotions', '/reviews'].includes(path))

function PagePlaceholder() {
  const { pathname } = useLocation()
  const { content } = useSiteContent()
  const page = secondaryPages.find(({ path }) => path === pathname)
  if (!page) return <Navigate to="/" replace />
  if (pathname === '/faq') {
    const items = content.faqs.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
    return <main className="secondary-content-page"><section className="services-intro"><span className="eyebrow"><CircleHelp/> HELP & INFORMATION</span><h1>คำถามที่พบบ่อย</h1><p>รวมคำตอบเกี่ยวกับแพ็กเกจ ขั้นตอน และการส่งงาน</p></section>{items.length ? <div className="faq-list">{items.map((item, index) => <details className="faq-card" key={item.id}><summary><span>{String(index + 1).padStart(2, '0')}</span>{item.question}<ChevronDown/></summary><p>{item.answer}</p></details>)}</div> : <EmptyContent message="กำลังเพิ่มคำตอบที่พบบ่อยค่ะ"/>}</main>
  }
  if (pathname === '/promotions') {
    const today = new Date().toLocaleDateString('en-CA')
    const items = content.promotions.filter((item) => item.isPublished && (!item.validFrom || item.validFrom <= today) && (!item.validUntil || item.validUntil >= today)).sort((a, b) => a.sortOrder - b.sortOrder)
    return <main className="secondary-content-page"><section className="services-intro"><span className="eyebrow"><Sparkles/> SPECIAL OFFERS</span><h1>โปรโมชั่น</h1><p>ข้อเสนอพิเศษสำหรับงานวิดีโอของคุณ</p></section>{items.length ? <div className="promotion-grid">{items.map((item) => <article className="promotion-card" key={item.id}><span className="promotion-discount">{item.discountText}</span><h2>{item.title}</h2><p>{item.description}</p><small>{item.validFrom} – {item.validUntil}</small><ul>{item.conditions.map((condition) => <li key={condition}>{condition}</li>)}</ul><a className="button button-primary" href={item.ctaUrl || content.settings.lineUrl}>สอบถามโปรโมชั่น <ArrowRight/></a></article>)}</div> : <EmptyContent message="ยังไม่มีโปรโมชั่นที่เปิดใช้งานค่ะ"/>}</main>
  }
  const items = content.reviews.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
  return <main className="secondary-content-page"><section className="services-intro"><span className="eyebrow"><Heart/> KIND WORDS</span><h1>รีวิวจากลูกค้า</h1><p>ขอบคุณลูกค้าที่ให้เราได้ร่วมทำคลิปของคุณค่ะ</p></section>{items.length ? <div className="review-grid">{items.map((item) => { const image = getPortfolioCoverUrl(item.imagePath); return <article className="review-card" key={item.id}>{image && <img className="review-image" src={image} alt="ภาพรีวิวจากลูกค้า"/>}<span className="review-stars">{Array.from({ length: Math.max(0, Math.min(5, item.rating)) }, (_, index) => <Star key={index}/>)}</span><blockquote>{item.quote}</blockquote><strong>{item.customerName}</strong></article> })}</div> : <EmptyContent message="กำลังเพิ่มภาพและรีวิวจากลูกค้าค่ะ"/>}</main>
}

function EmptyContent({ message }: { message: string }) {
  return <div className="secondary-empty"><Sparkles/><p>{message}</p></div>
}

function queueLabel(status: 'open' | 'limited' | 'closed') {
  return status === 'open' ? 'เปิดรับงาน' : status === 'limited' ? 'รับงานจำนวนจำกัด' : 'ปิดรับงาน'
}

function HomePage() {
  const { content } = useSiteContent()
  const featured = content.portfolio.filter((item) => item.isPublished && item.featured).slice(0, 3)
  const packages = content.packages.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder).slice(0, 3)
  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="hero-content">
          <span className={`hero-notice queue-${content.settings.queueStatus}`}><i /> <BadgeCheck/> {queueLabel(content.settings.queueStatus)} · {content.settings.queueMessage}</span>
          <div className={`hero-avatar${content.settings.heroImagePath ? ' has-image' : ''}`} aria-hidden="true">{content.settings.heroImagePath ? <img src={getPortfolioCoverUrl(content.settings.heroImagePath)} alt=""/> : <Scissors/>}</div>
          <p className="hero-kicker">{content.settings.heroKicker}</p>
          <h1>{content.settings.heroTitle}</h1>
          <p className="hero-description">{content.settings.heroDescription}</p>
          <div className="hero-actions"><Link className="button button-primary" to="/portfolio"><Video/> ดูผลงาน</Link><Link className="button button-blue" to="/calculator"><Calculator/> คำนวณราคา</Link><Link className="button button-outline" to="/services"><Sparkles/> ดูราคา</Link></div>
          <a className="button line-button" href={content.settings.lineUrl}><MessageCircle/> ติดต่อ LINE ({content.settings.lineId})</a>
          <div className="hero-benefits"><span><Heart/><b>คุมโทนสีละมุน</b><small>Color & Mood</small></span><span><Sparkles/><b>ฟอนต์น่ารัก</b><small>Cute Typography</small></span><span><Clock3/><b>ส่งงานไว</b><small>2–4 วันทำการ</small></span><span><Check/><b>แก้ไขฟรี 2 ครั้ง</b><small>2 Free Revisions</small></span></div>
        </div>
      </section>
      <section className="home-section featured-section">
        <div className="section-heading"><span className="eyebrow">PORTFOLIO SHOWCASE</span><h2>Featured Works</h2><p>ตัวอย่างผลงานตัดต่อคัดพิเศษ กดดูผลงานทั้งหมดได้เลยค่ะ</p></div>
        <div className="featured-grid">{featured.map((work) => { const cover = getPortfolioCoverUrl(work.coverImagePath); return <Link to="/portfolio" className="work-card" key={work.id}><div className="work-art">{cover ? <img className="content-cover-image" src={cover} alt=""/> : <Film/>}<b><Play/></b><small>{work.ratio === 'vertical' ? '9:16' : '16:9'} · {work.platform}</small></div><div className="work-meta"><span className="pill">{work.category}</span><strong>{work.title}</strong></div></Link> })}</div>
        <Link className="text-link" to="/portfolio">ดูผลงานทั้งหมด <ArrowRight/></Link>
      </section>
      <section className="home-section pricing-section">
        <div className="section-heading"><span className="eyebrow">TRANSPARENT PRICING</span><h2>Editing Packages</h2><p>ทุกแพ็กเกจรวมแต่งสี คุมโทน ใส่ฟอนต์น่ารัก เพลงและเอฟเฟกต์เสียงค่ะ</p></div>
        <div className="package-grid">{packages.map((item, index) => <article className={`package-card${item.featured ? ' is-popular' : ''}`} key={item.id}><span className="package-icon">{index === 0 ? <Video/> : <Scissors/>}</span>{item.featured && <span className="popular-pill">ยอดนิยม <Sparkles/></span>}<small>{item.duration}</small><h3>{item.name}</h3><p>ราคาเริ่มต้น</p><strong className="package-price">{formatPrice(item.price)}<small> บาท / คลิป</small></strong><Link className="package-order" to={`/calculator?package=${item.id}`}>คำนวณแพ็กเกจนี้ <ArrowRight/></Link></article>)}</div>
        <p className="pricing-note">* ราคาแพ็กเกจที่แสดงเป็นราคาเริ่มต้น ราคาจริงขึ้นอยู่กับรายละเอียดงานและยืนยันอีกครั้งทาง LINE</p>
        <Link className="button button-outline" to="/services">ดูบริการและเงื่อนไขทั้งหมด</Link>
      </section>
      <section className="home-section workflow-section">
        <div className="section-heading"><span className="eyebrow">4-STEP VISUAL WORKFLOW</span><h2>สั่งตัดต่อง่าย ๆ ใน 4 ขั้นตอน</h2><p>ส่งฟุตเทจ → มัดจำ 50% → ตรวจ Draft → รับไฟล์จริง</p></div>
        <div className="workflow-grid">{[
          ['01', 'ส่งฟุตเทจ + บรีฟ', 'ส่งลิงก์ Google Drive พร้อมสคริปต์ โทนสี และตัวอย่างที่ชอบ'],
          ['02', 'ชำระมัดจำ 50%', 'ล็อกคิวและเริ่มงานได้ทันที งานด่วนชำระเต็มพร้อมค่าบริการเพิ่ม'],
          ['03', 'ตรวจ Draft & แก้ไข', 'ดูตัวอย่างงานติดลายน้ำ และแจ้งแก้ฟรี 2 ครั้งในขอบเขตบรีฟ'],
          ['04', 'รับไฟล์ HD / 4K', 'ชำระส่วนที่เหลือ แล้วรับลิงก์ดาวน์โหลดไฟล์จริงทาง Google Drive'],
        ].map(([number, title, description]) => <article className="step-card" key={number}><span>{number}</span><h3>{title}</h3><p>{description}</p></article>)}</div>
        <div className="home-final-cta"><span>พร้อมเริ่มคลิปน่ารักชิ้นต่อไปหรือยังคะ?</span><Link className="button button-primary" to="/calculator">เริ่มคำนวณราคา <ArrowRight/></Link></div>
      </section>
    </main>
  )
}

function ServicesPage() {
  const { content } = useSiteContent()
  const packages = content.packages.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
  const addOns = content.addOns.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
  const additionalServices = content.otherServices.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
  return (
    <main className="services-page">
      <section className="services-intro"><span className="eyebrow"><Sparkles/> RATE CARD & SERVICES</span><h1>Services & Rates</h1><p>เรทราคาตัดต่อคลิป บริการเสริม และเงื่อนไขการทำงานอย่างโปร่งใส<br />เลือกแพ็กเกจที่เหมาะกับสไตล์คลิปของคุณได้เลยค่ะ</p><div><Link className="button button-primary" to="/calculator"><Calculator/> เปิดเครื่องคิดราคา + สรุปบรีฟ LINE</Link><Link className="button button-outline" to="/contact"><MessageCircle/> สอบถามคิวงาน</Link></div></section>
      <section className="services-block"><div className="services-block-heading"><h2><Scissors/> เรทราคาตัดต่อวิดีโอ</h2><span>ราคาเริ่มต้นต่อคลิป</span></div><div className="service-package-grid">{packages.map((item) => <article className={`service-package-card${item.featured ? ' is-featured' : ''}`} key={item.id}><div className="service-card-top"><span className="package-icon">{item.featured ? <Star/> : <Video/>}</span>{item.featured && <span className="popular-pill">ยอดนิยม <Sparkles/></span>}</div><span className="service-duration">{item.duration}</span><h3>{item.name}</h3><p className="service-description">{item.description}</p><strong className="service-price">{formatPrice(item.price)}<small> บาท / คลิป</small></strong><div className="service-includes"><b>ทุกแพ็กเกจรวม</b>{item.includes.map((feature) => <span key={feature}><Check/> {feature}</span>)}</div><Link className="package-order" to={`/calculator?package=${item.id}`}>เลือกแพ็กเกจนี้ <ArrowRight/></Link></article>)}</div></section>
      <section className="services-block addons-block"><div className="section-heading"><span className="eyebrow">PERSONALIZE YOUR VIDEO</span><h2>บริการเสริม (Add-on)</h2><p>เลือกเพิ่มได้ตามความต้องการของแต่ละคลิป</p></div><div className="addon-grid">{addOns.map((addon) => <article className="addon-card" key={addon.id}><span className="addon-mark"><Sparkles/></span><h3>{addon.name}</h3><p>{addon.description}</p><ul>{packages.map((pkg) => <li key={pkg.id}><span>{pkg.duration}</span><strong>+{addon.prices[pkg.id] ? `${addon.prices[pkg.id].toLocaleString('th-TH')} บาท` : '—'}</strong></li>)}</ul></article>)}</div></section>
      <section className="services-block"><div className="section-heading"><span className="eyebrow"><Clapperboard/> IDEAS & PRODUCTION</span><h2>บริการคิดคอนเทนต์และถ่ายทำ</h2></div><div className="other-service-grid">{additionalServices.map((service) => <article className="other-service-card" key={service.id}><span className="eyebrow">{service.duration}</span><h3>{service.name}</h3><strong className="service-price">{formatPrice(service.price)}<small> บาท / คลิป</small></strong><ul>{service.includes.map((feature) => <li key={feature}><Check/> {feature}</li>)}</ul><p className="service-note">{service.note}</p><Link className="package-order" to="/contact">สอบถามบริการนี้ทาง LINE <ArrowRight/></Link></article>)}</div></section>
      <section className="terms-panel"><div><span className="eyebrow">HOW IT WORKS</span><h2>เงื่อนไขและขั้นตอนการรับงาน</h2></div><div className="terms-grid"><article><b>01</b><h3>ส่งฟุตเทจและบรีฟ</h3><p>ส่งไฟล์ผ่าน Google Drive พร้อมสคริปต์และตัวอย่างสไตล์ที่ชอบทาง LINE</p></article><article><b>02</b><h3>มัดจำ 50%</h3><p>งานปกติชำระมัดจำเพื่อล็อกคิว งานด่วนภายใน 24 ชม. เพิ่ม 50% และชำระเต็มก่อนเริ่ม</p></article><article><b>03</b><h3>ตรวจ Draft</h3><p>รับ Draft ติดลายน้ำและแก้ไขฟรี 2 ครั้ง ภายในขอบเขตบรีฟเดิม</p></article><article><b>04</b><h3>รับไฟล์จริง</h3><p>ชำระส่วนที่เหลือแล้วรับไฟล์ HD/4K ไม่มีลายน้ำทาง Google Drive</p></article></div><p className="cancel-note">ยกเลิกระหว่างดำเนินงาน ขอสงวนสิทธิ์ไม่คืนเงินมัดจำ · ราคาจริงอาจปรับตามความซับซ้อนและรายละเอียดงาน</p></section>
      <div className="services-bottom-cta"><span>ยังไม่แน่ใจว่าแพ็กเกจไหนเหมาะกับคลิปของคุณ?</span><Link className="button button-primary" to="/calculator">ลองคำนวณราคา <ArrowRight/></Link></div>
    </main>
  )
}

function CalculatorPage() {
  const { content } = useSiteContent()
  const packages = content.packages.filter((item) => item.isPublished)
  const addOns = content.addOns.filter((item) => item.isPublished)
  const params = new URLSearchParams(window.location.search)
  const initialPackage = packages.some(({ id }) => id === params.get('package')) ? params.get('package')! : packages[0]?.id
  const [clips, setClips] = useState<OrderClip[]>([{ ...createClip(initialPackage), packageId: initialPackage ?? '' }])
  const [rush, setRush] = useState(false)
  const [footage, setFootage] = useState('')
  const [reference, setReference] = useState('')
  const [brief, setBrief] = useState('')
  const [copied, setCopied] = useState(false)
  const estimate = calculateEstimate(clips, rush, packages, addOns)

  const updateClip = (id: string, update: (clip: OrderClip) => OrderClip) => setClips((current) => current.map((clip) => clip.id === id ? update(clip) : clip))
  const toggleAddOn = (clip: OrderClip, addOnId: string) => updateClip(clip.id, (item) => ({ ...item, addOnIds: item.addOnIds.includes(addOnId) ? item.addOnIds.filter((id) => id !== addOnId) : [...item.addOnIds, addOnId] }))
  const makeMessage = () => {
    const lines = ['สวัสดีค่ะ สนใจจองคิวตัดต่อวิดีโอค่ะ', ...clips.map((clip, index) => {
      const pkg = packages.find(({ id }) => id === clip.packageId)!
      const extras = clip.addOnIds.map((id) => addOns.find((addon) => addon.id === id)?.name).filter(Boolean)
      return `คลิปที่ ${index + 1}: ${pkg.name} (${pkg.duration})${extras.length ? ` · เพิ่ม ${extras.join(', ')}` : ''}`
    }), `รูปแบบงาน: ${rush ? 'ด่วนภายใน 24 ชั่วโมง' : 'ปกติ 2–4 วันทำการ'}`, `ยอดประเมินเริ่มต้น: ${formatBaht(estimate.total)}`, `ยอดชำระก่อนเริ่ม: ${formatBaht(estimate.deposit)}${estimate.balance ? ` · คงเหลือ ${formatBaht(estimate.balance)} หลังอนุมัติ Draft` : ''}`, ...(footage ? [`ฟุตเทจ: ${footage}`] : []), ...(reference ? [`ตัวอย่างสไตล์: ${reference}`] : []), ...(brief ? [`รายละเอียดเพิ่มเติม: ${brief}`] : []), 'เข้าใจว่าราคาจริงขึ้นอยู่กับรายละเอียดงานและรอทางร้านยืนยันค่ะ']
    return lines.join('\n')
  }
  const copyMessage = async () => {
    try { await navigator.clipboard.writeText(makeMessage()); setCopied(true); window.setTimeout(() => setCopied(false), 2200) } catch { setCopied(false) }
  }
  const lineUrl = `${content.settings.lineUrl}${content.settings.lineUrl.includes('?') ? '&' : '?'}text=${encodeURIComponent(makeMessage())}`

  if (!packages.length) return <main className="calculator-page"><section className="portfolio-empty"><CircleHelp/><h2>ยังไม่มีแพ็กเกจที่เปิดรับ</h2><p>ทัก LINE เพื่อสอบถามบริการและราคาได้ค่ะ</p><a className="button button-primary" href={content.settings.lineUrl}><MessageCircle/> ติดต่อ LINE</a></section></main>

  return (
    <main className="calculator-page">
      <section className="services-intro calculator-intro"><span className="eyebrow"><Calculator/> INSTANT PRICE ESTIMATOR</span><h1>Price Calculator</h1><p>เลือกจำนวนคลิป ความยาว และบริการเสริม เพื่อประเมินราคาเบื้องต้น<br />พร้อมสรุปบรีฟส่งเข้า LINE ได้ทันทีค่ะ</p></section>
      <div className={`calculator-queue queue-${content.settings.queueStatus}`}><span className="status-dot" /><div><strong>สถานะคิวงานปัจจุบัน: {queueLabel(content.settings.queueStatus)}</strong><p>{content.settings.queueMessage} · ราคาสรุปจริงยืนยันทาง LINE ค่ะ</p></div></div>
      <div className="calculator-layout">
        <section className="calculator-form">
          <div className="calculator-section-title"><span>01</span><div><h2>เลือกคลิปที่ต้องการสั่งตัดต่อ</h2><p>กำหนดแพ็กเกจและบริการเสริมแยกแต่ละคลิปได้</p></div></div>
          {clips.map((clip, index) => {
            const selected = packages.find(({ id }) => id === clip.packageId) ?? packages[0]
            const clipTotal = selected.price.min + clip.addOnIds.reduce((sum, id) => sum + (addOns.find((addon) => addon.id === id)?.prices[selected.id] ?? 0), 0)
            return <article className="calculator-clip" key={clip.id}><div className="clip-heading"><strong>คลิปที่ {index + 1}</strong><span>{formatBaht(clipTotal)} <small>ราคาเริ่มต้น</small></span>{clips.length > 1 && <button className="remove-clip" onClick={() => setClips((current) => current.filter(({ id }) => id !== clip.id))} aria-label={`ลบคลิปที่ ${index + 1}`}>ลบ</button>}</div><label className="field-label" htmlFor={`package-${clip.id}`}>ความยาวคลิปที่ตัดเสร็จ</label><select id={`package-${clip.id}`} value={clip.packageId} onChange={(event) => updateClip(clip.id, (item) => ({ ...item, packageId: event.target.value, addOnIds: item.addOnIds.filter((id) => addOns.some((addon) => addon.id === id)) }))}>{packages.map((pkg) => <option key={pkg.id} value={pkg.id}>{pkg.duration} · {pkg.name} · เริ่ม {formatBaht(pkg.price.min)}</option>)}</select><fieldset className="addon-options"><legend>บริการเสริมสำหรับคลิปนี้</legend>{addOns.map((addon) => <label key={addon.id} className={`addon-option${clip.addOnIds.includes(addon.id) ? ' selected' : ''}`}><input type="checkbox" checked={clip.addOnIds.includes(addon.id)} disabled={!addon.prices[selected.id]} onChange={() => toggleAddOn(clip, addon.id)} /><span>{addon.name}</span><strong>{addon.prices[selected.id] ? `+${formatBaht(addon.prices[selected.id])}` : 'ไม่มีสำหรับแพ็กเกจนี้'}</strong></label>)}</fieldset></article>
          })}
          <button className="add-clip-button" onClick={() => setClips((current) => [...current, createClip(packages[0]?.id)])}><Plus/> เพิ่มคลิปอีก 1 รายการ</button>
          <div className="calculator-section-title rush-title"><span>02</span><div><h2>เลือกระยะเวลาจัดทำ</h2><p>เลือกงานปกติหรืองานด่วนพิเศษ</p></div></div>
          <div className="rush-options"><label className={`rush-option${!rush ? ' selected' : ''}`}><input type="radio" name="rush" checked={!rush} onChange={() => setRush(false)} /><span><strong>งานปกติ</strong><small>2–4 วันทำการ · ชำระมัดจำ 50%</small></span></label><label className={`rush-option${rush ? ' selected' : ''}`}><input type="radio" name="rush" checked={rush} onChange={() => setRush(true)} /><span><strong>งานด่วนพิเศษ ภายใน 24 ชม.</strong><small>เพิ่มค่าบริการ 50% · ชำระเต็มก่อนเริ่มงาน</small></span></label></div>
          <div className="calculator-section-title brief-title"><span>03</span><div><h2>แนบลิงก์และบรีฟ (ไม่บังคับ)</h2><p>ข้อมูลนี้จะอยู่ในข้อความ LINE ที่คุณส่งเท่านั้น</p></div></div>
          <label className="field-label" htmlFor="footage-url">ลิงก์ฟุตเทจ Google Drive</label><input id="footage-url" className="text-field" type="url" placeholder="https://drive.google.com/..." value={footage} onChange={(event) => setFootage(event.target.value)} />
          <label className="field-label" htmlFor="reference-url">ลิงก์ตัวอย่างสไตล์ที่ชอบ</label><input id="reference-url" className="text-field" type="url" placeholder="TikTok / Reels / YouTube" value={reference} onChange={(event) => setReference(event.target.value)} />
          <label className="field-label" htmlFor="brief-text">รายละเอียดเพิ่มเติม / โทนที่ต้องการ</label><textarea id="brief-text" className="text-field" rows={3} placeholder="เช่น โทนสี ช่วงเวลาที่อยากเน้น หรือข้อความบนคลิป" value={brief} onChange={(event) => setBrief(event.target.value)} />
        </section>
        <aside className="estimate-card"><span className="eyebrow">ORDER SUMMARY</span><h2>สรุปรายการประเมินราคา</h2><p className="estimate-count">{clips.length} คลิป · ราคาตั้งต้นตามแพ็กเกจที่เลือก</p><div className="estimate-lines">{clips.map((clip, index) => { const pkg = packages.find(({ id }) => id === clip.packageId) ?? packages[0]; const extras = clip.addOnIds.reduce((sum, id) => sum + (addOns.find((addon) => addon.id === id)?.prices[pkg.id] ?? 0), 0); return <div className="estimate-line" key={clip.id}><span>คลิปที่ {index + 1}: {pkg.duration}{extras ? ' + บริการเสริม' : ''}</span><strong>{formatBaht(pkg.price.min + extras)}</strong></div> })}</div>{rush && <div className="estimate-line rush-fee"><span>ค่าบริการด่วน +50%</span><strong>{formatBaht(estimate.rushFee)}</strong></div>}<div className="estimate-total"><span>ยอดรวมประเมินเริ่มต้น</span><strong>{formatBaht(estimate.total)}</strong></div><div className="estimate-payment"><div><span>{rush ? 'ชำระก่อนเริ่มงาน (100%)' : 'มัดจำก่อนเริ่มงาน (50%)'}</span><strong>{formatBaht(estimate.deposit)}</strong></div>{!rush && <div><span>ส่วนที่เหลือเมื่ออนุมัติ Draft</span><strong>{formatBaht(estimate.balance)}</strong></div>}</div><p className="estimate-disclaimer">ราคาเป็นการประเมินเบื้องต้น ราคาจริงขึ้นอยู่กับความซับซ้อนและรายละเอียด ร้านจะยืนยันอีกครั้งทาง LINE</p><a className="button button-primary estimate-line-button" href={lineUrl} target="_blank" rel="noreferrer">ส่งสรุปให้ร้านทาง LINE <ArrowUpRight/></a><button className="copy-summary" onClick={copyMessage}>{copied ? <><Check/> คัดลอกแล้ว</> : <><Copy/> คัดลอกข้อความสรุป</>}</button><details className="message-preview"><summary>ดูตัวอย่างข้อความที่จะส่งให้ร้าน</summary><pre>{makeMessage()}</pre></details></aside>
      </div>
    </main>
  )
}

function PortfolioPage() {
  const { content } = useSiteContent()
  const [type, setType] = useState<'all' | 'video' | 'graphic'>('all')
  const [ratio, setRatio] = useState<'all' | ManagedPortfolioItem['ratio']>('all')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState<ManagedPortfolioItem | null>(null)
  const portfolio = content.portfolio.filter((item) => item.isPublished).sort((a, b) => a.sortOrder - b.sortOrder)
  const categories = Array.from(new Set(portfolio.filter((item) => item.category !== 'กราฟิก').map(({ category: itemCategory }) => itemCategory)))
  const filtered = portfolio.filter((item) => (type === 'all' || (type === 'graphic' ? item.category === 'กราฟิก' : item.category !== 'กราฟิก')) && (ratio === 'all' || item.ratio === ratio) && (category === 'all' || item.category === category))
  return (
    <main className="portfolio-page">
      <section className="services-intro portfolio-intro"><span className="eyebrow"><GalleryVerticalEnd/> OUR SHOWREEL & PORTFOLIO</span><h1>Portfolio Gallery</h1><p>รวมตัวอย่างแนวทางงานตัดต่อวิดีโอ คอนเทนต์โซเชียลมีเดีย<br />และกราฟิกสไตล์ Coquette เลือกดูตามหมวดที่สนใจได้เลยค่ะ</p></section>
      <section className="portfolio-controls" aria-label="ตัวกรองผลงาน"><div className="filter-row"><strong>ประเภท:</strong>{([{ id: 'all', Icon: ListFilter, label: `ทั้งหมด (${portfolio.length})` }, { id: 'video', Icon: Film, label: `งานคอนเทนต์ (${portfolio.filter((item) => item.category !== 'กราฟิก').length})` }, { id: 'graphic', Icon: Palette, label: `งานกราฟิก (${portfolio.filter((item) => item.category === 'กราฟิก').length})` }] as const).map(({Icon:FilterIcon,...filter}) => <button key={filter.id} className={`filter-chip${type === filter.id ? ' active' : ''}`} onClick={() => { setType(filter.id); setCategory('all') }}><FilterIcon/> {filter.label}</button>)}</div><div className="filter-row"><strong>สัดส่วนชิ้นงาน:</strong>{([{ id: 'all', Icon: ListFilter, label: 'ทั้งหมด' }, { id: 'vertical', Icon: GalleryVerticalEnd, label: 'แนวตั้ง (9:16 / โปสเตอร์)' }, { id: 'horizontal', Icon: RectangleHorizontal, label: 'แนวนอน (16:9 / ปกคลิป)' }] as const).map(({Icon:RatioIcon,...filter}) => <button key={filter.id} className={`filter-chip${ratio === filter.id ? ' active' : ''}`} onClick={() => setRatio(filter.id)}><RatioIcon/> {filter.label}</button>)}</div><div className="filter-row"><strong>หมวดหมู่ย่อย:</strong><button className={`filter-chip${category === 'all' ? ' active soft' : ''}`} onClick={() => setCategory('all')}>ทุกหมวดหมู่</button>{categories.map((item) => <button key={item} className={`filter-chip${category === item ? ' active' : ''}`} onClick={() => { setCategory(item); setType('video') }}><Tag/> {item}</button>)}</div><span className="result-count">แสดง {filtered.length} รายการ</span></section>
      <section className="portfolio-grid" aria-live="polite">{filtered.length ? filtered.map((item, index) => { const cover = getPortfolioCoverUrl(item.coverImagePath); return <button className={`portfolio-card art-${index % 5}${item.ratio === 'horizontal' ? ' is-horizontal' : ''}`} key={item.id} onClick={() => setSelected(item)} aria-label={`ดูรายละเอียด ${item.title}`} title={`ดูรายละเอียด ${item.title}`}><span className="portfolio-art">{cover ? <img className="content-cover-image" src={cover} alt=""/> : <span className="portfolio-symbol" aria-hidden="true"><Film/></span>}<span className="portfolio-play">{item.category === 'กราฟิก' ? <Image/> : <Play/>}</span><span className="portfolio-placeholder-label">{item.videoUrl ? 'PLAY VIDEO' : item.category === 'กราฟิก' ? 'GRAPHIC CONCEPT' : 'VIDEO CONCEPT'}</span></span><span className="portfolio-card-info"><span className="portfolio-tags"><small>{item.category === 'กราฟิก' ? <><Palette/> กราฟิก</> : <><Film/> คอนเทนต์</>}</small><small>{item.category}</small><small>{item.platform}</small></span><strong>{item.title}</strong><span>{item.ratio === 'vertical' ? <GalleryVerticalEnd/> : <RectangleHorizontal/>} {item.ratio === 'vertical' ? '9:16 แนวตั้ง' : '16:9 แนวนอน'} · {item.tone}</span></span></button> }) : <div className="portfolio-empty"><span><CircleHelp/></span><h2>ยังไม่มีผลงานในตัวกรองนี้</h2><p>ลองเลือกหมวดหมู่อื่นเพื่อดูตัวอย่างแนวทางงานค่ะ</p><button className="filter-chip active" onClick={() => { setType('all'); setRatio('all'); setCategory('all') }}><Trash/> ล้างตัวกรอง</button></div>}</section>
      <div className="portfolio-note">เลือกผลงานเพื่อดูรายละเอียดและเปิดวิดีโอต้นฉบับ</div>
      {selected && <div className="portfolio-modal-backdrop" role="presentation" onClick={() => setSelected(null)}><section className="portfolio-modal" role="dialog" aria-modal="true" aria-labelledby="portfolio-modal-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setSelected(null)} aria-label="ปิดรายละเอียด" title="ปิดรายละเอียด"><X/></button>{(selected.videoStorage === 'r2' || selected.videoUrl?.startsWith('/api/videos/')) ? <video className="portfolio-video-player portfolio-video-player-primary" src={getPortfolioCoverUrl(selected.videoUrl)} controls playsInline preload="auto"/> : <div className="modal-art">{getPortfolioCoverUrl(selected.coverImagePath) ? <img className="content-cover-image" src={getPortfolioCoverUrl(selected.coverImagePath)} alt=""/> : <Film/>}<small>{selected.ratio === 'vertical' ? '9:16' : '16:9'} · {selected.platform}</small></div>}<span className="eyebrow">{selected.category} · {selected.platform}</span><h2 id="portfolio-modal-title">{selected.title}</h2><p>{selected.description}</p>{selected.videoUrl && selected.videoStorage !== 'r2' && !selected.videoUrl.startsWith('/api/videos/') && <a className="button button-outline" href={selected.videoUrl} target="_blank" rel="noreferrer">เปิดวิดีโอผลงาน <ArrowUpRight/></a>}<Link className="button button-primary" to="/calculator">สนใจงานแนวนี้ · คำนวณราคา</Link></section></div>}
    </main>
  )
}

function ContactPage() {
  const { content } = useSiteContent()
  const [copied, setCopied] = useState(false)
  const copyLineId = async () => {
    try { await navigator.clipboard.writeText(content.settings.lineId); setCopied(true); window.setTimeout(() => setCopied(false), 2200) } catch { setCopied(false) }
  }
  const prep = [
    ['01', 'ไฟล์ฟุตเทจวิดีโอ', 'อัปโหลดไฟล์ทั้งหมดขึ้น Google Drive และตั้งสิทธิ์เป็น “ทุกคนที่มีลิงก์ดูได้”'],
    ['02', 'สคริปต์หรือข้อความ', 'เตรียมลำดับเรื่อง หัวข้อ Text ที่อยากเน้น หรือบทพูดในคลิป'],
    ['03', 'ตัวอย่างสไตล์ที่ชอบ (Ref.)', 'ส่งลิงก์คลิปตัวอย่าง โทนสี หรือจังหวะเพลงที่อยากใช้เป็นแนวทาง'],
    ['04', 'วันที่ต้องการใช้งาน', 'งานปกติใช้เวลา 2–4 วันทำการ หากต้องการภายใน 24 ชั่วโมงแจ้งร้านได้เลย'],
  ]
  return (
    <main className="contact-page">
      <section className="services-intro contact-intro"><span className="eyebrow"><MessageCircle/> GET IN TOUCH</span><h1>Contact Us</h1><p>พร้อมเนรมิตคลิปของคุณให้น่ารักโดดเด่นไหมคะ?<br />ทักมาปรึกษา สอบถามคิว หรือส่งตัวอย่างมาประเมินราคาได้เลยค่ะ</p></section>
      <section className="contact-queue"><span className="status-dot" /><div><strong><CircleCheck/> สถานะคิวงานปัจจุบัน: {content.settings.queueStatus === 'open' ? 'เปิดรับงาน' : content.settings.queueStatus === 'limited' ? 'รับงานจำนวนจำกัด' : 'ปิดรับงาน'}</strong><p>{content.settings.queueMessage}</p></div><Link to="/calculator">คำนวณราคา <ArrowRight/></Link></section>
      <section className="contact-channels"><article className="contact-channel-card line-channel"><Sparkles className="contact-corner-icon" aria-hidden="true"/><span className="channel-icon"><BrandIcon brand="line"/></span><span className="eyebrow">ช่องทางหลัก</span><h2>LINE Official Account</h2><p>สอบถามคิว ส่งบรีฟ และรับการยืนยันราคาได้ทาง LINE</p><div className="copy-id-row"><strong>{content.settings.lineId}</strong><button className="copy-summary" title={copied ? 'คัดลอกแล้ว' : 'คัดลอก LINE ID'} onClick={copyLineId}>{copied ? <><Check/> คัดลอกแล้ว</> : <><Copy/> คัดลอกไอดี</>}</button></div><a className="button button-primary channel-cta" href={content.settings.lineUrl} target="_blank" rel="noreferrer">เปิดแชท LINE ทันที <ArrowUpRight/></a></article><article className="contact-channel-card tiktok-channel"><Sparkles className="contact-corner-icon" aria-hidden="true"/><span className="channel-icon tiktok-icon"><BrandIcon brand="tiktok"/></span><span className="eyebrow">ติดตามผลงาน</span><h2>TikTok Official</h2><p>รับชมตัวอย่างคลิป เทคนิค และอัปเดตงานสไตล์น่ารัก</p><div className="copy-id-row"><strong>{content.settings.tiktokUrl.replace('https://www.tiktok.com/', '@')}</strong></div><a className="button button-outline channel-cta" href={content.settings.tiktokUrl} target="_blank" rel="noreferrer">ติดตาม TikTok <ArrowUpRight/></a></article></section>
      <section className="contact-prep"><div className="section-heading"><span className="eyebrow">BEFORE YOU MESSAGE</span><h2>เตรียมอะไรบ้างก่อนส่งบรีฟ?</h2><p>มีข้อมูลเหล่านี้จะช่วยให้ร้านประเมินราคาและเริ่มงานได้ไวขึ้นค่ะ</p></div><div className="prep-grid">{prep.map(([number, title, description], index) => { const StepIcon = [Upload, FileText, Image, CalendarDays][index]; return <article className="prep-card" key={number}><span><StepIcon/></span><div><h3>{title}</h3><p>{description}</p></div></article> })}</div></section>
      <section className="contact-bottom"><div><span className="eyebrow">LET’S MAKE SOMETHING CUTE</span><h2>มีคลิปในใจแล้วหรือยังคะ?</h2><p>เลือกแพ็กเกจและบริการเสริม แล้วแนบลิงก์บรีฟส่งเข้า LINE ได้ในไม่กี่ขั้นตอน</p></div><Link className="button button-primary" to="/calculator">เริ่มคำนวณและส่งบรีฟ <ArrowRight/></Link></section>
    </main>
  )
}

function MusicPlayer() {
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  return (
    <aside className={`music-player${collapsed ? ' is-collapsed' : ''}`} aria-label="เครื่องเล่นเพลงพื้นหลัง">
      <span className="music-disc" aria-hidden="true"><Music2/></span>
      {!collapsed && <div className="music-copy"><strong>{playing ? 'เพลงบรรเลงน่ารัก' : 'เพลงบรรเลงเบา ๆ'}</strong><small>{playing ? 'กำลังเล่นเพลงคลอ' : 'แตะปุ่มเพื่อเล่นเพลง'}</small></div>}
      <button className="icon-button" title={playing ? 'หยุดเพลง' : 'เล่นเพลง'} onClick={() => setPlaying(!playing)} aria-label={playing ? 'หยุดเพลง' : 'เล่นเพลง'}>{playing ? <Pause/> : <Play/>}</button>
      {!collapsed && <button className="icon-button" title={muted ? 'เปิดเสียง' : 'ปิดเสียง'} onClick={() => setMuted(!muted)} aria-label={muted ? 'เปิดเสียง' : 'ปิดเสียง'}>{muted ? <VolumeX/> : <Speaker/>}</button>}
      <button className="icon-button" title={collapsed ? 'ขยายเครื่องเล่นเพลง' : 'ย่อเครื่องเล่นเพลง'} onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'ขยายเครื่องเล่นเพลง' : 'ย่อเครื่องเล่นเพลง'}><ChevronDown/></button>
    </aside>
  )
}

function SiteAppShell() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [queueExpanded, setQueueExpanded] = useState(false)
  const location = useLocation()
  useEffect(() => {
    setMenuOpen(false)
    setQueueExpanded(false)
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [location.pathname])
  const { content, isPreview, isLoading, error } = useSiteContent()
  if (location.pathname.startsWith('/admin')) return <Routes><Route path="/admin/login" element={<AdminLoginPage/>}/><Route path="/admin/callback" element={<AdminCallbackPage/>}/><Route path="/admin" element={<AdminPage/>}/><Route path="*" element={<Navigate to="/admin" replace/>}/></Routes>
  if (isLoading) return <main className="admin-loading"><span className="spin"><Sparkles/></span> กำลังโหลดเนื้อหาเว็บไซต์...</main>
  if (!content) return <main className="admin-login-page"><section className="admin-login-card"><span className="eyebrow">DATABASE CONTENT</span><h1>ยังโหลดข้อมูลเว็บไซต์ไม่ได้</h1><p>{error || 'ยังไม่มีเนื้อหาที่เผยแพร่ในฐานข้อมูล กรุณาตรวจสอบ API และข้อมูลใน MongoDB'}</p><a className="button button-outline" href="/">ลองโหลดอีกครั้ง</a></section></main>
  return <SiteContentView content={content} isPreview={isPreview} error={error} location={location} menuOpen={menuOpen} setMenuOpen={setMenuOpen} queueExpanded={queueExpanded} setQueueExpanded={setQueueExpanded}/>
}

function SiteContentView({ content, isPreview, error, location, menuOpen, setMenuOpen, queueExpanded, setQueueExpanded }: { content: NonNullable<ReturnType<typeof useSiteContent>['content']>; isPreview: boolean; error: string; location: ReturnType<typeof useLocation>; menuOpen: boolean; setMenuOpen: (open: boolean) => void; queueExpanded: boolean; setQueueExpanded: (open: boolean) => void }) {
  if (isPreview && error) return <main className="admin-login-page"><section className="admin-login-card"><AdminStatus>{error}</AdminStatus><Link className="button button-primary" to="/admin/login">เข้าสู่ระบบเจ้าของ</Link></section></main>
  return (
    <div className="site-shell" data-color-theme={content.settings.colorTheme ?? 'rose'}>
      {isPreview && <div className="draft-preview-banner"><span><Eye/> PREVIEW · ลูกค้าจะยังไม่เห็นฉบับร่างนี้</span><Link to="/admin"><ArrowLeft/> กลับไปแก้ไข</Link></div>}
      {error && !isPreview && <div className="content-load-notice">ยังเชื่อมต่อฐานข้อมูลไม่ได้ กำลังแสดงเนื้อหาเริ่มต้น · {error}</div>}
      <header className="topbar">
        <Link className="brand" to="/" aria-label={`${content.settings.brandName} หน้าแรก`}><span className={`brand-mark${content.settings.heroImagePath ? ' has-image' : ''}`}>{content.settings.heroImagePath ? <img src={getPortfolioCoverUrl(content.settings.heroImagePath)} alt=""/> : <><span>{content.settings.brandName.trim().replace(/^@+/, '').charAt(0) || 'K'}</span><i><Sparkles/></i></>}</span><span><strong>{content.settings.brandName}</strong><small>{content.settings.tagline}</small></span></Link>
        <nav className="top-nav" aria-label="เมนูหลัก">{desktopNavPages.map(({ path, label, Icon: NavIcon }) => <Link key={path} to={path} className={location.pathname === path ? 'active' : ''} onClick={() => setMenuOpen(false)}><NavIcon/><span>{label}</span></Link>)}<div className="top-nav-more"><button type="button" className={menuOpen || moreNavPages.some(({ path }) => location.pathname === path) ? 'active' : ''} aria-expanded={menuOpen} aria-controls="desktop-more-menu" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal/><span>เพิ่มเติม</span><ChevronDown/></button>{menuOpen && <div className="nav-dropdown" id="desktop-more-menu">{moreNavPages.map(({ path, label, Icon: NavIcon }) => <Link key={path} to={path} className={location.pathname === path ? 'active' : ''} onClick={() => setMenuOpen(false)}><NavIcon/><span>{label}</span></Link>)}</div>}</div></nav>
        <Link className="button button-primary top-contact" to="/calculator"><Calculator/> <span>คำนวณราคา</span></Link>
      </header>
      <div className={`queue-status queue-${content.settings.queueStatus}${queueExpanded ? ' is-expanded' : ''}`}><span className="status-dot"/><strong className="queue-status-label">สถานะคิว: {content.settings.queueStatus === 'open' ? 'เปิดรับงาน' : content.settings.queueStatus === 'limited' ? 'รับงานจำนวนจำกัด' : 'ปิดรับงาน'}</strong><span className="status-separator">·</span><span className="queue-status-message">{content.settings.queueMessage}</span><Link className="queue-status-brief" to="/calculator">ส่งบรีฟได้เลย <ArrowRight/></Link><button className="queue-status-toggle" type="button" aria-label={queueExpanded ? 'ซ่อนข้อความสถานะคิว' : 'ดูข้อความสถานะคิว'} aria-expanded={queueExpanded} onClick={() => setQueueExpanded(!queueExpanded)}><ChevronDown/></button></div>
      {menuOpen && <div className="mobile-more-panel" id="mobile-more-menu"><span className="mobile-more-heading">เพิ่มเติม</span>{moreNavPages.map(({ path, label, Icon: NavIcon }) => <Link key={path} to={path} className={location.pathname === path ? 'active' : ''} onClick={() => setMenuOpen(false)}><NavIcon/><span>{label}</span><ArrowRight/></Link>)}</div>}
      <nav className="mobile-bottom-nav" aria-label="เมนูมือถือ">{mobileNavPages.map(({ path, label, Icon: NavIcon }) => <Link key={path} to={path} className={location.pathname === path ? 'active' : ''}><NavIcon/><span>{label === 'บริการและราคา' ? 'ราคา' : label}</span></Link>)}<button type="button" className={menuOpen || moreNavPages.some(({ path }) => location.pathname === path) ? 'active' : ''} aria-expanded={menuOpen} aria-controls="mobile-more-menu" onClick={() => setMenuOpen(!menuOpen)}><MoreHorizontal/><span>เพิ่มเติม</span></button></nav>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/services" element={<ServicesPage />} />
        <Route path="/calculator" element={<CalculatorPage />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/contact" element={<ContactPage />} />
        {secondaryPages.map(({ path }) => <Route key={path} path={path} element={<PagePlaceholder />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <footer className="site-footer"><div className="footer-brand"><span><Sparkles/></span><strong>{content.settings.brandName}</strong><p>{content.settings.footerDescription}</p></div><div><strong>เมนูเว็บไซต์</strong><div className="footer-links">{pages.map(({ path, label, Icon:NavIcon }) => <Link key={path} to={path}><NavIcon/> {label}</Link>)}</div></div><div><strong>ช่องทางติดต่อ</strong><p><MessageCircle/> LINE OA: <a href={content.settings.lineUrl}>{content.settings.lineId}</a></p><p><Clock3/> เวลาตอบแชท 09:00–22:00 น.</p></div><small className="copyright">© 2026 {content.settings.brandName} · Made with care</small></footer>
      <MusicPlayer />
    </div>
  )
}

export default function App() {
  return <SiteContentProvider><SiteAppShell/></SiteContentProvider>
}
