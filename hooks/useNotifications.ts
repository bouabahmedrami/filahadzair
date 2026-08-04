// hooks/useNotifications.ts
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getNotifications, getUnreadCount, markAsRead, markAllAsRead,
  deleteNotification, deleteAllRead, subscribeToNotifications
} from '@/lib/api/notifications'
import type { Notification } from '@/types'
import { toast } from 'sonner'

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount]     = useState(0)
  const [loading, setLoading]             = useState(true)
  const unsubRef = useRef<(() => void) | null>(null)

  const load = useCallback(async () => {
    try {
      const [notifs, count] = await Promise.all([getNotifications(), getUnreadCount()])
      setNotifications(notifs)
      setUnreadCount(count)
    } catch { /* silent */ }
    finally { setLoading(false) }
  }, [])

  useEffect(() => {
    load()

    // Realtime subscription
    unsubRef.current = subscribeToNotifications((newNotif) => {
      setNotifications(prev => [newNotif, ...prev])
      setUnreadCount(prev => prev + 1)
      // Show toast for new notifications
      toast(newNotif.title, {
        description: newNotif.body,
        icon: newNotif.icon || '🔔',
        duration: 5000,
      })
      // Browser push notification if permitted
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(newNotif.title, {
          body:  newNotif.body,
          icon:  '/icons/icon-192x192.svg',
          badge: '/icons/icon-72x72.svg',
          tag:   newNotif.id,
        })
      }
    })

    return () => { unsubRef.current?.() }
  }, [load])

  const handleMarkRead = useCallback(async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
    await markAsRead(id)
  }, [])

  const handleMarkAllRead = useCallback(async () => {
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })))
    setUnreadCount(0)
    await markAllAsRead()
  }, [])

  const handleDelete = useCallback(async (id: string) => {
    const notif = notifications.find(n => n.id === id)
    setNotifications(prev => prev.filter(n => n.id !== id))
    if (notif && !notif.is_read) setUnreadCount(prev => Math.max(0, prev - 1))
    await deleteNotification(id)
  }, [notifications])

  const handleDeleteAllRead = useCallback(async () => {
    setNotifications(prev => prev.filter(n => !n.is_read))
    await deleteAllRead()
    toast.success('Notifications lues supprimées')
  }, [])

  return {
    notifications, unreadCount, loading,
    markRead: handleMarkRead,
    markAllRead: handleMarkAllRead,
    deleteOne: handleDelete,
    deleteAllRead: handleDeleteAllRead,
    reload: load,
  }
}

// ─── Push notification permission ─────────────────────────────────────────────
export async function requestPushPermission(): Promise<NotificationPermission> {
  if (!('Notification' in window)) return 'denied'
  if (Notification.permission === 'granted') return 'granted'
  if (Notification.permission === 'denied') return 'denied'
  return await Notification.requestPermission()
}

export function getPushPermissionStatus(): NotificationPermission | 'unsupported' {
  if (!('Notification' in window)) return 'unsupported'
  return Notification.permission
}
