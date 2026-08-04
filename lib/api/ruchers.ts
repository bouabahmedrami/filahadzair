// lib/api/ruchers.ts
import { createClient } from '@/lib/supabase/client'
import type { Rucher } from '@/types'

export async function getRuchers(): Promise<Rucher[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('ruchers')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createRucher(
  rucher: Omit<Rucher, 'id' | 'user_id' | 'created_at' | 'updated_at'>
): Promise<Rucher> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data, error } = await supabase
    .from('ruchers')
    .insert({
      ...rucher,
      user_id: user.id,
      location: `POINT(${rucher.longitude} ${rucher.latitude})`
    })
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateRucher(id: string, updates: Partial<Rucher>): Promise<Rucher> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('ruchers')
    .update(updates)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteRucher(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('ruchers').delete().eq('id', id)
  if (error) throw error
}
