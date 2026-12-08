import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('your-project'))
export const supabase = isSupabaseConfigured && url && anonKey ? createClient(url, anonKey, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true },
}) : null

export const isLocalAdminConfigured = Boolean(import.meta.env.VITE_ADMIN_EMAIL && import.meta.env.VITE_ADMIN_PASSWORD)
export const localAdminEmail = String(import.meta.env.VITE_ADMIN_EMAIL ?? '').trim().toLowerCase()
export const localAdminPassword = String(import.meta.env.VITE_ADMIN_PASSWORD ?? '')
const localOwnerSessionKey = 'kitten-studio-owner-session'

export function isLocalOwnerSession() {
  return sessionStorage.getItem(localOwnerSessionKey) === 'active'
}

export function signInLocalOwner(email: string, password: string) {
  if (!isLocalAdminConfigured || email.trim().toLowerCase() !== localAdminEmail || password !== localAdminPassword) return false
  sessionStorage.setItem(localOwnerSessionKey, 'active')
  return true
}

export function signOutLocalOwner() {
  sessionStorage.removeItem(localOwnerSessionKey)
}

