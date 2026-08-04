// lib/api/parcelles.ts
import { createClient } from '@/lib/supabase/client'
import type { Parcelle } from '@/types'

export async function getParcelles(): Promise<Parcelle[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('parcelles')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}

export async function getParcelle(id: string): Promise<Parcelle> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('parcelles')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data
}

export async function createParcelle(
  parcelle: Omit<Parcelle, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<Parcelle> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data, error } = await supabase
    .from('parcelles')
    .insert({ ...parcelle, user_id: user.id })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateParcelle(
  id: string,
  updates: Partial<Parcelle>
): Promise<Parcelle> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('parcelles')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteParcelle(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('parcelles')
    .delete()
    .eq('id', id)

  if (error) throw error
}

export async function searchParcelles(query: string): Promise<Parcelle[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('parcelles')
    .select('*')
    .or(`nom.ilike.%${query}%,proprietaire.ilike.%${query}%,commune.ilike.%${query}%,culture_principale.ilike.%${query}%`)
    .order('created_at', { ascending: false })

  if (error) throw error
  return data || []
}
