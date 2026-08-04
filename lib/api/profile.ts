// lib/api/profile.ts
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/types'

export async function getProfile(): Promise<Profile | null> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) throw error
  return data
}

export async function updateProfile(updates: Partial<Omit<Profile, 'id' | 'email' | 'created_at'>>): Promise<Profile> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data, error } = await supabase
    .from('profiles')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', user.id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updatePassword(newPassword: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.auth.updateUser({ password: newPassword })
  if (error) throw error
}

export async function deleteAccount(): Promise<void> {
  const supabase = createClient()
  // Deleting auth user cascades to profile via FK
  const { error } = await supabase.rpc('delete_user')
  if (error) throw error
}

export async function getAccountStats() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const [parcelles, ruchers, elevage] = await Promise.all([
    supabase.from('parcelles').select('id, superficie', { count: 'exact' }).eq('user_id', user.id),
    supabase.from('ruchers').select('id, nombre_ruches', { count: 'exact' }).eq('user_id', user.id),
    supabase.from('elevage').select('id, nombre_tetes', { count: 'exact' }).eq('user_id', user.id),
  ])

  return {
    parcelles: parcelles.count || 0,
    superficie: (parcelles.data || []).reduce((s, p) => s + (p.superficie || 0), 0),
    ruchers: ruchers.count || 0,
    ruches: (ruchers.data || []).reduce((s, r) => s + (r.nombre_ruches || 0), 0),
    elevages: elevage.count || 0,
    tetes: (elevage.data || []).reduce((s, e) => s + (e.nombre_tetes || 0), 0),
    member_since: user.created_at,
  }
}
