// app/dashboard/layout.tsx
'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  Map, LayoutDashboard, Wheat, Beef, Carrot,
  Search, Settings, LogOut, ChevronRight, RefreshCw,
  Share2, Download, Bell, Crown, History, CalendarDays, FileText, Users,
  Menu, X
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useSync } from '@/hooks/useSync'
import OfflineBanner from '@/components/ui/OfflineBanner'
import InstallPWA from '@/components/ui/InstallPWA'
import NotificationBell from '@/components/ui/NotificationBell'

const NAV_ITEMS = [
  { href: '/dashboard',                    icon: LayoutDashboard, label: 'Tableau de bord', exact: true },
  { href: '/dashboard/admin',              icon: Crown,           label: 'Administration',  adminOnly: true },
  { href: '/dashboard/map',                icon: Map,             label: 'Carte interactive' },
  { href: '/dashboard/cultures',           icon: Carrot,          label: 'Légumes & Fruits' },
  { href: '/dashboard/elevage',            icon: Beef,            label: 'Élevage' },
  { href: '/dashboard/cereales',           icon: Wheat,           label: 'Céréales' },
  { href: '/dashboard/recherche',          icon: Search,          label: 'Recherche' },
  { href: '/dashboard/statistiques',       icon: LayoutDashboard, label: 'Statistiques' },
  { href: '/dashboard/partage',            icon: Share2,          label: 'Partage' },
  { href: '/dashboard/export',             icon: Download,        label: 'Exporter' },
  { href: '/dashboard/notifications',      icon: Bell,            label: 'Notifications' },
  { href: '/dashboard/historique',           icon: History,         label: 'Historique' },
  { href: '/dashboard/calendrier',          icon: CalendarDays,    label: 'Calendrier' },
  { href: '/dashboard/rapports',            icon: FileText,        label: 'Rapports DSA' },
  { href: '/dashboard/fellahin',            icon: Users,           label: 'Fellahin' },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, profile, loading, signOut } = useAuth()
  const { isOnline, status, lastSync, sync } = useSync()
  const router   = useRouter()
  const pathname = usePathname()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [mounted, setMounted] = useState(false)

  useEffect(() => { setMounted(true) }, [])

  // close sidebar when route changes (mobile)
  useEffect(() => { setSidebarOpen(false) }, [pathname])

  useEffect(() => {
    if (!loading && !user) router.push('/auth/login')
  }, [user, loading, router])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{background: '#0d2b1a'}}>
        <div className="text-center">
          <Image src="/logo.png" alt="FilahaDzair" width={80} height={80} className="mx-auto mb-3 rounded-xl animate-pulse" />
          <p className="text-sm" style={{color: '#c9a84c'}}>Chargement...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  const handleSignOut = async () => {
    await signOut()
    router.push('/')
  }

  return (
    <div className="flex h-screen overflow-hidden" style={{background: '#f5f0e8'}}>
      {/* Sidebar */}
      {/* Mobile overlay */}
      {mounted && sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 lg:hidden"
          style={{background: 'rgba(0,0,0,0.5)'}} />
      )}

      <aside
        className={`w-64 flex flex-col shadow-lg shrink-0 fixed lg:static inset-y-0 left-0 z-50 transition-transform duration-300 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
        style={{background: '#0d2b1a', borderRight: '1px solid rgba(201,168,76,0.2)'}}>
        {/* Logo */}
        <div className="px-6 py-5" style={{borderBottom: '1px solid rgba(201,168,76,0.2)'}}>
          <div className="flex items-center gap-3">
            <Image src="/logo.png" alt="FilahaDzair" width={40} height={40} className="rounded-xl" />
            <div className="flex-1 min-w-0">
              <p className="font-bold leading-tight" style={{color: '#c9a84c'}}>FilahaDzair</p>
              <p className="text-xs" style={{color: 'rgba(201,168,76,0.5)'}}>Gestion Agricole</p>
            </div>
            <NotificationBell />
            <button onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded-lg" aria-label="Fermer">
              <X size={20} style={{color: '#c9a84c'}} />
            </button>
          </div>
        </div>

        {/* Online status */}
        <div className="px-3 pt-3">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium"
            style={{background: isOnline ? 'rgba(201,168,76,0.1)' : 'rgba(251,191,36,0.1)', color: isOnline ? '#c9a84c' : '#fbbf24'}}>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full animate-pulse" style={{background: isOnline ? '#c9a84c' : '#fbbf24'}} />
              {isOnline ? 'En ligne' : 'Hors-ligne'}
            </div>
            {isOnline && (
              <button onClick={() => sync(false)} disabled={status === 'syncing'}
                className="transition-colors" title="Synchroniser" style={{color: '#c9a84c'}}>
                <RefreshCw size={13} className={status === 'syncing' ? 'animate-spin' : ''} />
              </button>
            )}
          </div>
        </div>

        {/* User info */}
        <div className="px-4 py-3 mx-3 mt-3 rounded-xl" style={{background: 'rgba(201,168,76,0.1)', border: '1px solid rgba(201,168,76,0.2)'}}>
          <p className="font-semibold text-sm truncate" style={{color: '#c9a84c'}}>{profile?.full_name || 'Utilisateur'}</p>
          <p className="text-xs" style={{color: 'rgba(201,168,76,0.7)'}}>
            {profile?.role === 'agent' ? 'Agent DSA' :
             profile?.role === 'superviseur' ? 'Superviseur Wilaya' :
             profile?.role === 'admin' ? 'Admin National' :
             profile?.role === 'inspecteur' ? 'Inspecteur' :
             'Agent DSA'}
          </p>
          {profile?.wilaya && (
            <p className="text-xs mt-0.5" style={{color: 'rgba(201,168,76,0.5)'}}>📍 {profile.wilaya}</p>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.filter(item => !( (item as any).adminOnly && !['admin','superviseur'].includes(profile?.role || ''))).map(item => {
            const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href}
                className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 cursor-pointer"
                style={{
                  background: isActive ? 'rgba(201,168,76,0.2)' : 'transparent',
                  color: isActive ? '#c9a84c' : 'rgba(201,168,76,0.6)',
                  fontWeight: isActive ? '700' : '500',
                }}>
                <item.icon size={18} />
                <span className="flex-1">{item.label}</span>
                {isActive && <ChevronRight size={14} style={{color: '#c9a84c'}} />}
              </Link>
            )
          })}
        </nav>

        {/* Bottom */}
        <div className="px-3 pb-4 space-y-1 pt-3" style={{borderTop: '1px solid rgba(201,168,76,0.2)'}}>
          <Link href="/dashboard/parametres"
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all"
            style={{color: 'rgba(201,168,76,0.6)'}}>
            <Settings size={18} />
            <span>Paramètres</span>
          </Link>
          <button onClick={handleSignOut}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all w-full"
            style={{color: '#ef4444'}}>
            <LogOut size={18} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 shadow-sm shrink-0"
          style={{background: '#0d2b1a'}}>
          <button onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 rounded-lg" aria-label="Menu">
            <Menu size={22} style={{color: '#c9a84c'}} />
          </button>
          <Image src="/logo.png" alt="FilahaDzair" width={28} height={28} className="rounded-lg" />
          <span className="font-bold text-sm" style={{color: '#c9a84c'}}>FilahaDzair</span>
        </div>

        <OfflineBanner />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>

      <InstallPWA />
    </div>
  )
}
