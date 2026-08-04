// lib/api/elevage.ts
import { createClient } from '@/lib/supabase/client'
import type { Elevage } from '@/types'

export async function getElevages(): Promise<Elevage[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('elevage')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createElevage(
  elevage: Omit<Elevage, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<Elevage> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data, error } = await supabase
    .from('elevage')
    .insert({
      ...elevage,
      user_id: user.id,
      location: `POINT(${elevage.longitude} ${elevage.latitude})`
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateElevage(id: string, updates: Partial<Elevage>): Promise<Elevage> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('elevage')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteElevage(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('elevage').delete().eq('id', id)
  if (error) throw error
}
