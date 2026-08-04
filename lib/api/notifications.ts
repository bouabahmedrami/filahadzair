// lib/api/notifications.ts
import { createClient } from '@/lib/supabase/client'
import type { Notification } from '@/types'

export async function getNotifications(limit = 50): Promise<Notification[]> {
  const supabase = createClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit)
  if (error) throw error
  return data || []
}

export async function getUnreadCount(): Promise<number> {
  const supabase = createClient()
  const { count, error } = await supabase
    .from('notifications')
    .select('*', { count: 'exact', head: true })
    .eq('is_read', false)
  if (error) throw error
  return count || 0
}

export async function markAsRead(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id)
  if (error) throw error
}

export async function markAllAsRead(): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const { error } = await supabase.rpc('mark_all_notifications_read', { p_user_id: user.id })
  if (error) throw error
}

export async function deleteNotification(id: string): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase.from('notifications').delete().eq('id', id)
  if (error) throw error
}

export async function deleteAllRead(): Promise<void> {
  const supabase = createClient()
  const { error } = await supabase
    .from('notifications')
    .delete()
    .eq('is_read', true)
  if (error) throw error
}

export async function createNotification(notif: {
  type: Notification['type']
  title: string
  body: string
  icon?: string
  link?: string
}): Promise<Notification> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')
  const { data, error } = await supabase
    .from('notifications')
    .insert({ ...notif, user_id: user.id })
    .select()
    .single()
  if (error) throw error
  return data
}

// Subscribe to realtime new notifications
export function subscribeToNotifications(
  onNew: (notification: Notification) => void
): () => void {
  const supabase = createClient()
  const channel = supabase
    .channel('notifications-realtime')
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications' },
      (payload) => onNew(payload.new as Notification)
    )
    .subscribe()

  return () => { supabase.removeChannel(channel) }
}

// Seed seasonal notifications
export async function seedNotifications(): Promise<void> {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  const { data: profile } = await supabase
    .from('profiles')
    .select('wilaya')
    .eq('id', user.id)
    .single()
  await supabase.rpc('seed_notifications', {
    p_user_id: user.id,
    p_wilaya: profile?.wilaya || null,
  })
}
