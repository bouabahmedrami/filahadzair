// components/ui/NotificationBell.tsx
'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, X, CheckCheck, Trash2, ExternalLink, Loader2 } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'
import { formatDate } from '@/lib/utils'
import type { Notification } from '@/types'

const TYPE_STYLES: Record<string, { bg: string; border: string; dot: string; icon: string }> = {
  success: { bg: 'bg-green-50',  border: 'border-green-100', dot: 'bg-green-500',  icon: '✅' },
  info:    { bg: 'bg-blue-50',   border: 'border-blue-100',  dot: 'bg-blue-500',   icon: 'ℹ️' },
  warning: { bg: 'bg-amber-50',  border: 'border-amber-100', dot: 'bg-amber-500',  icon: '⚠️' },
  alert:   { bg: 'bg-red-50',    border: 'border-red-100',   dot: 'bg-red-500',    icon: '🚨' },
  saison:  { bg: 'bg-emerald-50',border: 'border-emerald-100',dot: 'bg-emerald-500',icon: '🌱' },
  sync:    { bg: 'bg-purple-50', border: 'border-purple-100',dot: 'bg-purple-500', icon: '🔄' },
  partage: { bg: 'bg-indigo-50', border: 'border-indigo-100',dot: 'bg-indigo-500', icon: '🔗' },
  system:  { bg: 'bg-gray-50',   border: 'border-gray-100',  dot: 'bg-gray-500',   icon: '⚙️' },
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const dropRef = useRef<HTMLDivElement>(null)
  const router  = useRouter()
  const {
    notifications, unreadCount, loading,
    markRead, markAllRead, deleteOne, deleteAllRead,
  } = useNotifications()

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleNotifClick = async (notif: Notification) => {
    if (!notif.is_read) await markRead(notif.id)
    if (notif.link) { router.push(notif.link); setOpen(false) }
  }

  const recent = notifications.slice(0, 8)

  return (
    <div className="relative" ref={dropRef}>
      {/* Bell button */}
      <button onClick={() => setOpen(o => !o)}
        className={`relative flex items-center justify-center w-9 h-9 rounded-xl transition-all ${
          open ? 'bg-green-100 text-green-800' : 'hover:bg-gray-100 text-gray-500 hover:text-gray-800'
        }`}>
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center px-1 animate-in zoom-in-50">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-12 w-96 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 animate-in slide-in-from-top-2">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 bg-gray-50">
            <div className="flex items-center gap-2">
              <Bell size={15} className="text-green-700" />
              <span className="font-bold text-sm text-gray-800">Notifications</span>
              {unreadCount > 0 && (
                <span className="text-xs bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} non lu{unreadCount > 1 ? 'es' : 'e'}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <button onClick={markAllRead} title="Tout marquer lu"
                  className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 hover:text-green-700 transition-colors">
                  <CheckCheck size={15} />
                </button>
              )}
              <button onClick={() => { router.push('/dashboard/notifications'); setOpen(false) }}
                title="Voir tout" className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 transition-colors">
                <ExternalLink size={14} />
              </button>
              <button onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-500 transition-colors">
                <X size={15} />
              </button>
            </div>
          </div>

          {/* List */}
          <div className="max-h-[420px] overflow-y-auto divide-y divide-gray-50">
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 size={22} className="animate-spin text-green-600" />
              </div>
            ) : recent.length === 0 ? (
              <div className="text-center py-10">
                <Bell size={28} className="text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">Aucune notification</p>
              </div>
            ) : (
              recent.map(notif => {
                const s = TYPE_STYLES[notif.type] || TYPE_STYLES.info
                return (
                  <div key={notif.id}
                    className={`relative flex gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors group ${
                      !notif.is_read ? s.bg : ''
                    }`}
                    onClick={() => handleNotifClick(notif)}>
                    {/* Unread dot */}
                    {!notif.is_read && (
                      <div className={`absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${s.dot}`} />
                    )}
                    {/* Icon */}
                    <div className="shrink-0 text-xl leading-none mt-0.5">
                      {notif.icon || s.icon}
                    </div>
                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-tight ${!notif.is_read ? 'font-semibold text-gray-900' : 'font-medium text-gray-700'}`}>
                        {notif.title}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.body}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {formatDate(notif.created_at)}
                      </p>
                    </div>
                    {/* Delete on hover */}
                    <button
                      onClick={e => { e.stopPropagation(); deleteOne(notif.id) }}
                      className="shrink-0 opacity-0 group-hover:opacity-100 p-1 text-gray-300 hover:text-red-500 transition-all rounded">
                      <X size={13} />
                    </button>
                  </div>
                )
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100 bg-gray-50">
              <button onClick={deleteAllRead}
                className="text-xs text-gray-400 hover:text-red-500 transition-colors flex items-center gap-1">
                <Trash2 size={12} /> Supprimer les lues
              </button>
              <button onClick={() => { router.push('/dashboard/notifications'); setOpen(false) }}
                className="text-xs text-green-700 font-semibold hover:text-green-800 transition-colors">
                Voir toutes ({notifications.length})
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
