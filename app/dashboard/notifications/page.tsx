'use client'

import { useState, useEffect } from 'react'
import { Bell, TrendingUp, CheckCircle, Carrot, Beef, Wheat, RefreshCw } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import ProductionModal from '@/components/production/ProductionModal'

export default function NotificationsPage() {
  const supabase = createClient()
  const [alerts, setAlerts] = useState<any[]>([])
  const [allRecords, setAllRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedRecord, setSelectedRecord] = useState<any>(null)
  const [selectedType, setSelectedType] = useState<any>(null)

  const loadAlerts = async () => {
    setLoading(true)
    try {
      const [c, e, cer] = await Promise.all([
        supabase.from('cultures_maraicheres').select('*'),
        supabase.from('elevage_new').select('*'),
        supabase.from('cereales').select('*'),
      ])

      const now = new Date()

      const checkRecord = (r: any, type: string) => {
        const dateStr = r.updated_at || r.created_at
        const lastUpdate = dateStr ? new Date(dateStr) : now
        const daysSince = Math.floor((now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24))
        return { ...r, type, daysSince, lastUpdate }
      }

      const cultures = (c.data || []).map(r => checkRecord(r, 'cultures'))
      const elevages = (e.data || []).map(r => checkRecord(r, 'elevage'))
      const cers = (cer.data || []).map(r => checkRecord(r, 'cereales'))

      const all = [...cultures, ...elevages, ...cers]
      setAllRecords(all)
      setAlerts(all.filter(r => r.daysSince >= 83).sort((a, b) => b.daysSince - a.daysSince))
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadAlerts() }, [])

  const TYPE_CONFIG: Record<string, any> = {
    cultures: { label: 'Légumes & Fruits', icon: Carrot,  color: '#f97316', bg: '#fff7ed' },
    elevage:  { label: 'Élevage',          icon: Beef,    color: '#b45309', bg: '#fef3c7' },
    cereales: { label: 'Céréales',         icon: Wheat,   color: '#a16207', bg: '#fefce8' },
  }

  const urgency = (days: number) => {
    if (days >= 90) return { label: '⚠️ Urgent — 3 mois dépassés', color: '#dc2626', bg: '#fef2f2' }
    return { label: '🔔 7 jours restants', color: '#d97706', bg: '#fffbeb' }
  }

  const urgent = alerts.filter(a => a.daysSince >= 90).length
  const warning = alerts.filter(a => a.daysSince >= 83 && a.daysSince < 90).length

  return (
    <div className="p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <Bell size={26} style={{ color: '#c9a84c' }} /> Notifications
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Alertes de mise à jour de production (tous les 3 mois)
          </p>
        </div>
        <button onClick={loadAlerts} disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 bg-white hover:bg-gray-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Actualiser
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 rounded-2xl p-4 border border-red-100">
          <div className="text-3xl font-extrabold text-red-600">{loading ? '—' : urgent}</div>
          <div className="text-sm font-semibold text-red-500 mt-1">⚠️ Urgent</div>
          <div className="text-xs text-red-400">+90 jours sans mise à jour</div>
        </div>
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100">
          <div className="text-3xl font-extrabold text-amber-600">{loading ? '—' : warning}</div>
          <div className="text-sm font-semibold text-amber-500 mt-1">🔔 7 jours</div>
          <div className="text-xs text-amber-400">Échéance proche</div>
        </div>
        <div className="bg-green-50 rounded-2xl p-4 border border-green-100">
          <div className="text-3xl font-extrabold text-green-600">{loading ? '—' : allRecords.length}</div>
          <div className="text-sm font-semibold text-green-500 mt-1">📋 Total</div>
          <div className="text-xs text-green-400">Enregistrements suivis</div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <div className="w-10 h-10 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-gray-400">Vérification en cours...</p>
        </div>
      ) : alerts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <CheckCircle size={52} className="mx-auto mb-3 text-green-400" />
          <p className="font-bold text-gray-700 text-lg">Tout est à jour ! ✅</p>
          <p className="text-sm text-gray-400 mt-1">
            Aucune production n'a dépassé 83 jours sans mise à jour
          </p>
          <p className="text-xs text-gray-300 mt-1">{allRecords.length} enregistrement(s) suivi(s)</p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-gray-500 mb-2">
            <b>{alerts.length}</b> enregistrement(s) à mettre à jour
          </p>
          {alerts.map(r => {
            const cfg = TYPE_CONFIG[r.type]
            const urg = urgency(r.daysSince)
            return (
              <div key={r.id}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-center gap-4 hover:shadow-md transition-all">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ background: cfg.bg }}>
                  <cfg.icon size={22} style={{ color: cfg.color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-gray-900">{r.nom}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{ background: cfg.bg, color: cfg.color }}>{cfg.label}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full font-semibold"
                      style={{ background: urg.bg, color: urg.color }}>{urg.label}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-500 flex-wrap">
                    <span>👤 {r.proprietaire}</span>
                    <span>📍 {r.commune}, {r.wilaya}</span>
                    <span>📦 <b>{r.production_3mois} {r.unite_production}</b></span>
                    <span className="font-semibold" style={{ color: urg.color }}>
                      ⏰ {r.daysSince} jours sans mise à jour
                    </span>
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    Dernière mise à jour : {r.lastUpdate.toLocaleDateString('fr-DZ')}
                  </div>
                </div>
                <button onClick={() => { setSelectedRecord(r); setSelectedType(r.type) }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border-2 flex-shrink-0 hover:scale-105 transition-all"
                  style={{ borderColor: cfg.color, color: cfg.color, background: cfg.bg }}>
                  <TrendingUp size={13} /> Mettre à jour
                </button>
              </div>
            )
          })}
        </div>
      )}

      {selectedRecord && selectedType && (
        <ProductionModal
          record={selectedRecord}
          recordType={selectedType}
          onClose={() => { setSelectedRecord(null); setSelectedType(null) }}
          onSaved={loadAlerts}
        />
      )}
    </div>
  )
}
