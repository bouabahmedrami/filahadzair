// lib/api/sharing.ts
import { createClient } from '@/lib/supabase/client'
import type { SharedLink, SharedData } from '@/types'

// Generate a URL-safe random token
function generateToken(length = 12): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  return Array.from(crypto.getRandomValues(new Uint8Array(length)))
    .map(b => chars[b % chars.length])
    .join('')
}

// ─── Owner operations ─────────────────────────────────────────────────────────

export async function getMySharedLinks(): Promise<SharedLink[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('shared_links')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createSharedLink(opts: {
  label: string
  description?: string
  share_parcelles?: boolean
  share_ruchers?: boolean
  share_elevage?: boolean
  share_stats?: boolean
  expires_at?: string | null
  max_views?: number | null
}): Promise<SharedLink> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const token = generateToken(14)

  const { data, error } = await supabase
    .from('shared_links')
    .insert({
      user_id: user.id,
      token,
      label:           opts.label,
      description:     opts.description || null,
      share_parcelles: opts.share_parcelles ?? true,
      share_ruchers:   opts.share_ruchers   ?? true,
      share_elevage:   opts.share_elevage   ?? true,
      share_stats:     opts.share_stats     ?? true,
      expires_at:      opts.expires_at      ?? null,
      max_views:       opts.max_views       ?? null,
      is_active:       true,
    })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateSharedLink(
  id: string,
  updates: Partial<Pick<SharedLink, 'label' | 'description' | 'is_active' | 'share_parcelles' | 'share_ruchers' | 'share_elevage' | 'share_stats' | 'expires_at' | 'max_views'>>
): Promise<SharedLink> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('shared_links')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteSharedLink(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('shared_links').delete().eq('id', id)
  if (error) throw error
}

export async function regenerateToken(id: string): Promise<SharedLink> {
  const supabase = createClient()
  const newToken = generateToken(14)
  const { data, error } = await supabase
    .from('shared_links')
    .update({ token: newToken })
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

// ─── Public access (no auth needed) ──────────────────────────────────────────

export async function getSharedData(token: string): Promise<SharedData> {
  const supabase = createClient()
  const { data, error } = await supabase.rpc('get_shared_data', { p_token: token })
  if (error) throw error
  if (data?.error) throw new Error(data.error)
  return data as SharedData
}

// Build the public share URL
export function buildShareUrl(token: string): string {
  const base = typeof window !== 'undefined'
    ? window.location.origin
    : (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')
  return `${base}/partage/${token}`
}
