import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Transform } from 'node:stream'
import { pipeline } from 'node:stream/promises'

const app = express()
const distDirectory = fileURLToPath(new URL('../dist/', import.meta.url))
const port = Number(process.env.PORT || process.env.API_PORT || 3001)
const uri = process.env.MONGODB_URI?.trim()
const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const adminPassword = process.env.ADMIN_PASSWORD
const tokenSecret = process.env.ADMIN_TOKEN_SECRET
const r2AccountId = process.env.R2_ACCOUNT_ID?.trim()
const r2AccessKeyId = process.env.R2_ACCESS_KEY_ID?.trim()
const r2SecretAccessKey = process.env.R2_SECRET_ACCESS_KEY
const r2Bucket = process.env.R2_BUCKET?.trim()
const r2PublicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim().replace(/\/$/, '')
const isR2Configured = Boolean(r2AccountId && r2AccessKeyId && r2SecretAccessKey && r2Bucket && r2PublicBaseUrl)
const allowedOrigins = new Set((process.env.WEB_ORIGINS || 'https://kittenwearglasses.wo-nad.workers.dev,http://localhost:5173,http://127.0.0.1:5173').split(',').map((value) => value.trim()).filter(Boolean))
const sessions = new Map()
const contentCollection = () => mongoose.connection.db.collection('site_content')
const now = () => new Date()
const publicContent = (doc) => doc?.published ?? null
const validContent = (value) => value && value.schemaVersion === 1 && value.settings && ['packages', 'addOns', 'otherServices', 'portfolio', 'faqs', 'promotions', 'reviews'].every((key) => Array.isArray(value[key]))
const encodeRfc3986 = (value) => encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex')
const hmac = (key, value, encoding) => crypto.createHmac('sha256', key).update(value).digest(encoding)
function createR2PresignedPut(key, expiresSeconds = 600) {
  const host = `${r2AccountId}.r2.cloudflarestorage.com`
  const path = `/${encodeRfc3986(r2Bucket)}/${key.split('/').map(encodeRfc3986).join('/')}`
  const nowDate = new Date()
  const amzDate = nowDate.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const shortDate = amzDate.slice(0, 8)
  const scope = `${shortDate}/auto/s3/aws4_request`
  const params = new URLSearchParams([
    ['X-Amz-Algorithm', 'AWS4-HMAC-SHA256'],
    ['X-Amz-Credential', `${r2AccessKeyId}/${scope}`],
    ['X-Amz-Date', amzDate],
    ['X-Amz-Expires', String(expiresSeconds)],
    ['X-Amz-SignedHeaders', 'host'],
  ])
  const canonicalQuery = [...params.entries()].map(([k, v]) => [encodeRfc3986(k), encodeRfc3986(v)]).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('&')
  const canonicalRequest = `PUT\n${path}\n${canonicalQuery}\nhost:${host}\n\nhost\nUNSIGNED-PAYLOAD`
  const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${scope}\n${sha256(canonicalRequest)}`
  const dateKey = hmac(`AWS4${r2SecretAccessKey}`, shortDate)
  const regionKey = hmac(dateKey, 'auto')
  const serviceKey = hmac(regionKey, 's3')
  const signingKey = hmac(serviceKey, 'aws4_request')
  const signature = hmac(signingKey, stringToSign, 'hex')
  return `https://${host}${path}?${canonicalQuery}&X-Amz-Signature=${signature}`
}

app.disable('x-powered-by')
// Base64 adds about one third to uploaded image size; allow the advertised 8 MB files plus JSON overhead.
app.use(express.json({ limit: '12mb' }))
app.use((request, response, next) => {
  const origin = request.headers.origin
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Access-Control-Allow-Credentials', 'true')
  }
  response.setHeader('Vary', 'Origin')
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  if (request.method === 'OPTIONS') { response.sendStatus(204); return }
  next()
})

const requireOwner = (request, response, next) => {
  const token = request.headers.authorization?.replace(/^Bearer\s+/i, '')
  const session = token && sessions.get(token)
  if (!session || session.expiresAt < Date.now()) {
    if (token) sessions.delete(token)
    response.status(401).json({ error: 'กรุณาเข้าสู่ระบบเจ้าของอีกครั้ง' })
    return
  }
  next()
}

const storeInlineMedia = async (content) => {
  const store = async (value, itemId) => {
    if (typeof value !== 'string' || !value.startsWith('data:')) return value
    const match = value.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/)
    if (!match) throw new Error('รองรับภาพ JPG, PNG หรือ WebP เท่านั้น')
    const data = Buffer.from(match[2], 'base64')
    if (data.length > 8 * 1024 * 1024) throw new Error('ภาพต้องมีขนาดไม่เกิน 8 MB')
    const hash = crypto.createHash('sha256').update(value).digest('hex')
    await mongoose.connection.db.collection('site_media').updateOne({ _id: hash }, { $setOnInsert: { itemId, mimeType: match[1], data, createdAt: now() } }, { upsert: true })
    return `/api/media/${hash}`
  }
  return {
    ...content,
    settings: { ...content.settings, heroImagePath: await store(content.settings.heroImagePath, 'hero-image') },
    portfolio: await Promise.all(content.portfolio.map(async (item) => ({ ...item, coverImagePath: await store(item.coverImagePath, item.id) }))),
    reviews: await Promise.all(content.reviews.map(async (item) => ({ ...item, imagePath: await store(item.imagePath, item.id) }))),
  }
}

app.get('/api/health', (_request, response) => {
  const databaseConnected = mongoose.connection.readyState === 1
  response.status(databaseConnected ? 200 : 503).json({ ok: databaseConnected, database: databaseConnected ? 'connected' : 'disconnected', videoStorage: isR2Configured ? 'r2' : 'gridfs' })
})

app.post('/api/auth/login', (request, response) => {
  const email = String(request.body?.email ?? '').trim().toLowerCase()
  const password = String(request.body?.password ?? '')
  const expectedEmail = Buffer.from(adminEmail ?? '')
  const actualEmail = Buffer.from(email)
  const emailOk = expectedEmail.length > 0 && expectedEmail.length === actualEmail.length && crypto.timingSafeEqual(expectedEmail, actualEmail)
  const expected = Buffer.from(adminPassword ?? '')
  const actual = Buffer.from(password)
  const passwordOk = expected.length > 0 && expected.length === actual.length && crypto.timingSafeEqual(expected, actual)
  if (!emailOk || !passwordOk) { response.status(401).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' }); return }
  const token = crypto.randomBytes(32).toString('base64url')
  sessions.set(token, { expiresAt: Date.now() + 1000 * 60 * 60 * 12 })
  response.json({ token, expiresIn: 43200 })
})

app.post('/api/auth/logout', requireOwner, (request, response) => {
  sessions.delete(request.headers.authorization?.replace(/^Bearer\s+/i, ''))
  response.sendStatus(204)
})

app.get('/api/site-content', async (_request, response) => {
  try {
    const doc = await contentCollection().findOne({ _id: 'main' })
    const published = doc?.published ?? (validContent(doc) ? doc : null)
    if (!published) { response.status(404).json({ error: 'Site content not found' }); return }
    response.setHeader('Cache-Control', 'no-store')
    response.json(published)
  } catch (error) {
    console.error('Failed to read site content:', error instanceof Error ? error.message : 'Unknown error')
    response.status(503).json({ error: 'Unable to load site content' })
  }
})

app.get('/api/admin/draft', requireOwner, async (_request, response) => {
  const doc = await contentCollection().findOne({ _id: 'main' })
  response.json(doc?.draft ?? doc?.published ?? (validContent(doc) ? doc : null))
})

app.put('/api/admin/draft', requireOwner, async (request, response) => {
  const content = request.body?.content
  if (!validContent(content)) { response.status(400).json({ error: 'รูปแบบเนื้อหาไม่ถูกต้อง' }); return }
  try {
    const normalized = await storeInlineMedia(content)
    const previous = await contentCollection().findOne({ _id: 'main' })
    await contentCollection().updateOne({ _id: 'main' }, { $set: { draft: normalized, updatedAt: now() }, $setOnInsert: { history: [], revision: 0, ...(previous?.published ? {} : { published: normalized, publishedAt: now() }) } }, { upsert: true })
  } catch (error) { response.status(400).json({ error: error instanceof Error ? error.message : 'บันทึกร่างไม่สำเร็จ' }); return }
  response.json({ ok: true })
})

app.post('/api/admin/publish', requireOwner, async (_request, response) => {
  const collection = contentCollection()
  const doc = await collection.findOne({ _id: 'main' })
  if (!doc?.draft) { response.status(400).json({ error: 'ไม่พบฉบับร่าง' }); return }
  const nextRevision = Number(doc.revision ?? 0) + 1
  const currentHistory = Array.isArray(doc.history) ? doc.history : []
  const history = doc.published ? [{ revision: Number(doc.revision ?? 1), publishedAt: doc.publishedAt ?? now(), content: doc.published }, ...currentHistory].slice(0, 20) : currentHistory
  const draft = await storeInlineMedia(doc.draft)
  await collection.updateOne({ _id: 'main' }, { $set: { draft } })
  const published = { ...draft, packages: draft.packages.filter((item) => item.isPublished), addOns: draft.addOns.filter((item) => item.isPublished), otherServices: draft.otherServices.filter((item) => item.isPublished), portfolio: draft.portfolio.filter((item) => item.isPublished), faqs: draft.faqs.filter((item) => item.isPublished), promotions: draft.promotions.filter((item) => item.isPublished), reviews: draft.reviews.filter((item) => item.isPublished) }
  await collection.updateOne({ _id: 'main' }, { $set: { published, publishedAt: now(), history, revision: nextRevision, updatedAt: now() } })
  response.json({ revision: nextRevision })
})

app.get('/api/admin/history', requireOwner, async (_request, response) => {
  const doc = await contentCollection().findOne({ _id: 'main' }, { projection: { history: 1 } })
  response.json((doc?.history ?? []).map(({ revision, publishedAt }) => ({ revision, published_at: publishedAt })))
})

app.post('/api/admin/restore/:revision', requireOwner, async (request, response) => {
  const revision = Number(request.params.revision)
  const collection = contentCollection()
  const doc = await collection.findOne({ _id: 'main' })
  const entry = doc?.history?.find((item) => item.revision === revision)
  if (!entry) { response.status(404).json({ error: 'ไม่พบเวอร์ชันที่เลือก' }); return }
  const nextRevision = Number(doc.revision ?? 0) + 1
  const history = [{ revision: Number(doc.revision ?? 1), publishedAt: doc.publishedAt ?? now(), content: doc.published }, ...(doc.history ?? [])].slice(0, 20)
  await collection.updateOne({ _id: 'main' }, { $set: { published: entry.content, draft: entry.content, history, revision: nextRevision, publishedAt: now(), updatedAt: now() } })
  response.json({ revision: nextRevision })
})

app.post('/api/admin/media', requireOwner, async (request, response) => {
  const { dataUrl, itemId } = request.body ?? {}
  const match = typeof dataUrl === 'string' && dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/)
  if (!match) { response.status(400).json({ error: 'รองรับภาพ JPG, PNG หรือ WebP เท่านั้น' }); return }
  const data = Buffer.from(match[2], 'base64')
  if (data.length > 8 * 1024 * 1024) { response.status(413).json({ error: 'ภาพต้องมีขนาดไม่เกิน 8 MB' }); return }
  const id = crypto.randomUUID()
  await mongoose.connection.db.collection('site_media').insertOne({ _id: id, itemId: String(itemId ?? '').slice(0, 100), mimeType: match[1], data, createdAt: now() })
  response.json({ path: `/api/media/${id}` })
})

app.post('/api/admin/videos/presign', requireOwner, (request, response) => {
  if (!isR2Configured) { response.status(503).json({ error: 'ยังไม่ได้ตั้งค่า Cloudflare R2 ใน API server' }); return }
  const mimeType = String(request.body?.mimeType ?? '')
  const size = Number(request.body?.size ?? 0)
  const fileName = String(request.body?.fileName ?? '')
  const allowed = new Map([['video/mp4', 'mp4'], ['video/webm', 'webm'], ['video/quicktime', 'mov']])
  const extension = allowed.get(mimeType)
  if (!extension) { response.status(415).json({ error: 'รองรับคลิป MP4, WebM หรือ MOV เท่านั้น' }); return }
  if (!Number.isFinite(size) || size <= 0 || size > 100 * 1024 * 1024) { response.status(413).json({ error: 'คลิปต้องมีขนาดมากกว่า 0 และไม่เกิน 100 MB' }); return }
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '-').slice(-100)
  const key = `portfolio/${crypto.randomUUID()}-${safeName || `video.${extension}`}`
  response.json({ uploadUrl: createR2PresignedPut(key), publicUrl: `${r2PublicBaseUrl}/${key}`, key })
})

app.post('/api/admin/videos/gridfs-legacy', requireOwner, async (request, response) => {
  const mimeType = request.headers['content-type']
  const allowed = new Set(['video/mp4', 'video/webm', 'video/quicktime'])
  const maxBytes = 100 * 1024 * 1024
  const declaredSize = Number(request.headers['content-length'] ?? 0)
  if (!allowed.has(mimeType)) { response.status(415).json({ error: 'รองรับคลิป MP4, WebM หรือ MOV เท่านั้น' }); return }
  if (declaredSize > maxBytes) { response.status(413).json({ error: 'คลิปต้องมีขนาดไม่เกิน 100 MB' }); return }
  const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'portfolio_videos', chunkSizeBytes: 1024 * 1024 })
  const upload = bucket.openUploadStream(crypto.randomUUID(), { contentType: mimeType, metadata: { itemId: String(request.headers['x-item-id'] ?? '').slice(0, 100), originalName: String(request.headers['x-file-name'] ?? '').slice(0, 200), createdAt: now() } })
  let size = 0
  const limit = new Transform({ transform(chunk, _encoding, callback) { size += chunk.length; if (size > maxBytes) callback(new Error('คลิปต้องมีขนาดไม่เกิน 100 MB')); else callback(null, chunk) } })
  try {
    await pipeline(request, limit, upload)
    response.json({ path: `/api/videos/${upload.id.toString()}` })
  } catch (error) {
    if (upload.id) await bucket.delete(upload.id).catch(() => undefined)
    const message = error instanceof Error ? error.message : 'อัปโหลดคลิปไม่สำเร็จ'
    response.status(message.includes('100 MB') ? 413 : 400).json({ error: message })
  }
})

app.get('/api/media/:id', async (request, response) => {
  try {
    const media = await mongoose.connection.db.collection('site_media').findOne({ _id: request.params.id })
    if (!media) { response.sendStatus(404); return }
    response.setHeader('Content-Type', media.mimeType)
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    response.send(Buffer.from(media.data.buffer, media.data.byteOffset, media.data.byteLength))
  } catch { response.sendStatus(404) }
})

app.route('/api/videos/:id').head(async (request, response) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) { response.sendStatus(404); return }
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'portfolio_videos' })
    const file = (await bucket.find({ _id: new mongoose.Types.ObjectId(request.params.id) }).toArray())[0]
    if (!file) { response.sendStatus(404); return }
    response.setHeader('Content-Type', file.contentType || 'application/octet-stream')
    response.setHeader('Content-Length', String(file.length))
    response.setHeader('Accept-Ranges', 'bytes')
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    response.setHeader('CDN-Cache-Control', 'public, max-age=31536000, immutable')
    response.setHeader('Vary', 'Range')
    response.status(200).end()
  } catch { response.sendStatus(404) }
}).get(async (request, response) => {
  try {
    if (!mongoose.isValidObjectId(request.params.id)) { response.sendStatus(404); return }
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'portfolio_videos' })
    const files = await bucket.find({ _id: new mongoose.Types.ObjectId(request.params.id) }).toArray()
    const file = files[0]
    if (!file) { response.sendStatus(404); return }
    response.setHeader('Content-Type', file.contentType || 'application/octet-stream')
    response.setHeader('Accept-Ranges', 'bytes')
    response.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
    response.setHeader('CDN-Cache-Control', 'public, max-age=31536000, immutable')
    response.setHeader('Vary', 'Range')
    const range = request.headers.range?.match(/^bytes=(\d*)-(\d*)$/)
    if (range) {
      const start = range[1] ? Number(range[1]) : Math.max(0, file.length - Number(range[2]))
      const chunkBytes = 16 * 1024 * 1024
      const requestedEnd = range[2] && range[1] ? Number(range[2]) : start + chunkBytes - 1
      const end = Math.min(requestedEnd, start + chunkBytes - 1, file.length - 1)
      if (start >= file.length || start > end) { response.status(416).setHeader('Content-Range', `bytes */${file.length}`).end(); return }
      response.status(206)
      response.setHeader('Content-Range', `bytes ${start}-${end}/${file.length}`)
      response.setHeader('Content-Length', String(end - start + 1))
      response.setHeader('X-Content-Type-Options', 'nosniff')
      await pipeline(bucket.openDownloadStream(file._id, { start, end: end + 1 }), response)
      return
    }
    response.setHeader('Content-Length', String(file.length))
    response.setHeader('X-Content-Type-Options', 'nosniff')
    await pipeline(bucket.openDownloadStream(file._id), response)
  } catch (error) {
    if (!response.headersSent) response.sendStatus(404)
    else if (!response.destroyed) response.destroy(error instanceof Error ? error : undefined)
  }
})

// Serve the Vite build from the same origin as the API in production.
app.use(express.static(distDirectory, { index: false }))
app.use((request, response, next) => {
  if ((request.method !== 'GET' && request.method !== 'HEAD') || request.path === '/api' || request.path.startsWith('/api/')) {
    next()
    return
  }
  response.sendFile(path.join(distDirectory, 'index.html'), (error) => {
    if (error) next(error)
  })
})

if (!uri) {
  console.error('MONGODB_URI is missing in .env')
  process.exit(1)
}
if (!adminEmail || !adminPassword || !tokenSecret || tokenSecret.length < 32) {
  console.error('Set ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_TOKEN_SECRET (at least 32 characters) in server environment')
  process.exit(1)
}

try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 })
  console.log('MongoDB connected')
  app.listen(port, '0.0.0.0', () => console.log(`API server listening on port ${port}`))
} catch (error) {
  console.error('MongoDB connection failed:', error instanceof Error ? error.message.replace(/mongodb(?:\+srv)?:\/\/[^\s]+/gi, '[REDACTED_URI]') : 'Unknown error')
  process.exit(1)
}
