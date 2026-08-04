'use client'

import { useState, useEffect } from 'react'
import {
  Calendar, Plus, ChevronLeft, ChevronRight,
  Sprout, Wheat, Droplets, Leaf, Sun, AlertCircle,
  Check, Clock, X, Edit2, Trash2, Bell, Filter
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

// ── Types ────────────────────────────────────────────────────
type EventType = 'semence' | 'recolte' | 'traitement' | 'irrigation' | 'fertilisation' | 'autre'
type Statut    = 'planifie' | 'en_cours' | 'termine' | 'annule'

const TYPE_CONFIG: Record<EventType, { label: string; color: string; bg: string; icon: any }> = {
  semence:       { label: 'Semence',       color: '#16a34a', bg: '#f0fdf4', icon: Sprout   },
  recolte:       { label: 'Récolte',       color: '#c9a84c', bg: '#fefce8', icon: Wheat    },
  traitement:    { label: 'Traitement',    color: '#dc2626', bg: '#fef2f2', icon: AlertCircle },
  irrigation:    { label: 'Irrigation',   color: '#0369a1', bg: '#e0f2fe', icon: Droplets  },
  fertilisation: { label: 'Fertilisation',color: '#7c3aed', bg: '#ede9fe', icon: Leaf      },
  autre:         { label: 'Autre',         color: '#6b7280', bg: '#f9fafb', icon: Sun       },
}

const STATUT_CONFIG: Record<Statut, { label: string; color: string; bg: string }> = {
  planifie: { label: 'Planifié',  color: '#0369a1', bg: '#e0f2fe' },
  en_cours: { label: 'En cours',  color: '#d97706', bg: '#fffbeb' },
  termine:  { label: 'Terminé',   color: '#16a34a', bg: '#f0fdf4' },
  annule:   { label: 'Annulé',    color: '#6b7280', bg: '#f3f4f6' },
}

const MONTHS = ['Janvier','Février','Mars','Avril','Mai','Juin','Juillet','Août','Septembre','Octobre','Novembre','Décembre']
const DAYS   = ['Dim','Lun','Mar','Mer','Jeu','Ven','Sam']

// ── Seasonal suggestions for Algeria ────────────────────────
const SEASONAL: Record<number, { type: EventType; label: string; desc: string }[]> = {
  1:  [{ type:'semence', label:'Semis pomme de terre', desc:'Début de saison' }, { type:'traitement', label:'Traitement arboriculture', desc:'Taille hivernale' }],
  2:  [{ type:'semence', label:'Semis tomate (serre)', desc:'Sous abri' }, { type:'fertilisation', label:'Fertilisation céréales', desc:'Apport azoté' }],
  3:  [{ type:'semence', label:'Semis maraîchage', desc:'Plein champ' }, { type:'irrigation', label:'Début irrigation', desc:'Premiers arrosages' }],
  4:  [{ type:'recolte', label:'Récolte fèves', desc:'Début récolte' }, { type:'traitement', label:'Traitement phytosanitaire', desc:'Protection cultures' }],
  5:  [{ type:'recolte', label:'Récolte blé précoce', desc:'Zones côtières' }, { type:'semence', label:'Semis maïs', desc:'Plein champ' }],
  6:  [{ type:'recolte', label:'Récolte blé/orge', desc:'Grande récolte' }, { type:'recolte', label:'Récolte abricot', desc:'Fruits d\'été' }],
  7:  [{ type:'recolte', label:'Récolte tomate', desc:'Pleine saison' }, { type:'irrigation', label:'Irrigation intensive', desc:'Forte chaleur' }],
  8:  [{ type:'recolte', label:'Récolte raisin', desc:'Vendanges' }, { type:'recolte', label:'Récolte figue', desc:'Pleine saison' }],
  9:  [{ type:'semence', label:'Semis céréales d\'automne', desc:'Blé, orge' }, { type:'recolte', label:'Récolte datte', desc:'Début récolte' }],
  10: [{ type:'semence', label:'Semis blé dur/tendre', desc:'Saison principale' }, { type:'recolte', label:'Récolte olive', desc:'Cueillette' }],
  11: [{ type:'fertilisation', label:'Fertilisation fond', desc:'Avant semis' }, { type:'traitement', label:'Traitement fongique', desc:'Protection hivernale' }],
  12: [{ type:'traitement', label:'Taille arboriculture', desc:'Repos végétatif' }, { type:'semence', label:'Semis sous serre', desc:'Légumes hivernaux' }],
}

// ── Main Component ───────────────────────────────────────────
export default function CalendrierPage() {
  const supabase = createClient()
  const [events, setEvents]       = useState<any[]>([])
  const [loading, setLoading]     = useState(true)
  const [profile, setProfile]     = useState<any>(null)
  const [currentDate, setCurrentDate] = useState(new Date())
  const [view, setView]           = useState<'month' | 'list' | 'upcoming'>('month')
  const [showForm, setShowForm]   = useState(false)
  const [editEvent, setEditEvent] = useState<any>(null)
  const [selectedDay, setSelectedDay] = useState<Date | null>(null)
  const [filterType, setFilterType] = useState<string>('all')

  const year  = currentDate.getFullYear()
  const month = currentDate.getMonth()

  const loadEvents = async () => {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data: p } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    setProfile(p)
    const { data } = await supabase
      .from('calendrier_events')
      .select('*')
      .eq('user_id', user.id)
      .order('date_debut', { ascending: true })
    setEvents(data || [])
    setLoading(false)
  }

  useEffect(() => { loadEvents() }, [])

  // Events for current month
  const monthEvents = events.filter(e => {
    const d = new Date(e.date_debut)
    return d.getFullYear() === year && d.getMonth() === month &&
      (filterType === 'all' || e.type === filterType)
  })

  // Upcoming events (next 30 days)
  const today = new Date(); today.setHours(0,0,0,0)
  const in30  = new Date(today); in30.setDate(today.getDate() + 30)
  const upcomingEvents = events
    .filter(e => {
      const d = new Date(e.date_debut)
      return d >= today && d <= in30 && e.statut !== 'annule' && e.statut !== 'termine' &&
        (filterType === 'all' || e.type === filterType)
    })
    .sort((a,b) => new Date(a.date_debut).getTime() - new Date(b.date_debut).getTime())

  // Alerts: events within rappel_jours days
  const alerts = events.filter(e => {
    const d = new Date(e.date_debut); d.setHours(0,0,0,0)
    const diff = (d.getTime() - today.getTime()) / 86400000
    return diff >= 0 && diff <= (e.rappel_jours || 3) && e.statut === 'planifie'
  })

  // Build calendar grid
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const grid: (number | null)[] = [...Array(firstDay).fill(null), ...Array.from({length: daysInMonth}, (_,i) => i+1)]
  while (grid.length % 7 !== 0) grid.push(null)

  const getEventsForDay = (day: number) =>
    events.filter(e => {
      const d = new Date(e.date_debut)
      return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day &&
        (filterType === 'all' || e.type === filterType)
    })

  const deleteEvent = async (id: string) => {
    if (!confirm('Supprimer cet événement ?')) return
    await supabase.from('calendrier_events').delete().eq('id', id)
    toast.success('🗑️ Événement supprimé')
    loadEvents()
  }

  const updateStatut = async (id: string, statut: Statut) => {
    await supabase.from('calendrier_events').update({ statut }).eq('id', id)
    toast.success('✅ Statut mis à jour')
    loadEvents()
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <Calendar size={26} style={{color:'#c9a84c'}}/> Calendrier Agricole
          </h1>
          <p className="text-sm text-gray-500 mt-1">Planifiez semences, récoltes et interventions</p>
        </div>
        <button onClick={() => { setEditEvent(null); setShowForm(true) }}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow hover:scale-105 transition-all"
          style={{background:'#c9a84c', color:'#0d2b1a'}}>
          <Plus size={16}/> Nouvel événement
        </button>
      </div>

      {/* Alerts banner */}
      {alerts.length > 0 && (
        <div className="mb-5 p-4 rounded-2xl border border-amber-200 bg-amber-50 flex items-start gap-3">
          <Bell size={18} className="text-amber-600 mt-0.5 flex-shrink-0"/>
          <div>
            <p className="font-bold text-amber-800 text-sm">
              {alerts.length} événement(s) dans les prochains jours !
            </p>
            <div className="flex flex-wrap gap-2 mt-1.5">
              {alerts.map(a => (
                <span key={a.id} className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700 font-semibold">
                  📅 {a.titre} — {new Date(a.date_debut).toLocaleDateString('fr-DZ')}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Seasonal suggestions */}
      {SEASONAL[month + 1] && (
        <div className="mb-5 p-4 rounded-2xl border border-green-100 bg-green-50">
          <p className="font-bold text-green-800 text-sm mb-2 flex items-center gap-1">
            <Sprout size={14}/> Suggestions saisonnières — {MONTHS[month]}
          </p>
          <div className="flex flex-wrap gap-2">
            {SEASONAL[month + 1].map((s, i) => {
              const tc = TYPE_CONFIG[s.type]
              return (
                <button key={i}
                  onClick={() => {
                    setEditEvent({
                      titre: s.label, description: s.desc, type: s.type,
                      date_debut: new Date(year, month, 1).toISOString().slice(0,10),
                      statut: 'planifie', rappel_jours: 3
                    })
                    setShowForm(true)
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold hover:scale-105 transition-all"
                  style={{background:tc.bg, color:tc.color, border:`1px solid ${tc.color}30`}}>
                  <tc.icon size={12}/> + {s.label}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* View tabs + filters */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
        <div className="flex gap-1 p-1 bg-gray-100 rounded-2xl">
          {[
            { id:'month',    label:'Mois' },
            { id:'upcoming', label:`À venir (${upcomingEvents.length})` },
            { id:'list',     label:'Liste' },
          ].map(v => (
            <button key={v.id} onClick={() => setView(v.id as any)}
              className="px-4 py-2 rounded-xl text-sm font-semibold transition-all"
              style={{
                background: view===v.id ? 'white' : 'transparent',
                color: view===v.id ? '#0d2b1a' : '#6b7280',
                boxShadow: view===v.id ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
              }}>{v.label}</button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Filter size={14} className="text-gray-400"/>
          <select value={filterType} onChange={e => setFilterType(e.target.value)}
            className="px-3 py-1.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
            <option value="all">Tous types</option>
            {Object.entries(TYPE_CONFIG).map(([v,c]) => <option key={v} value={v}>{c.label}</option>)}
          </select>
        </div>
      </div>

      {/* ── MONTH VIEW ── */}
      {view === 'month' && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {/* Month navigation */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <button onClick={() => setCurrentDate(new Date(year, month-1, 1))}
              className="p-2 rounded-xl hover:bg-gray-100 transition-all">
              <ChevronLeft size={18}/>
            </button>
            <h2 className="font-extrabold text-lg text-gray-800">
              {MONTHS[month]} {year}
            </h2>
            <button onClick={() => setCurrentDate(new Date(year, month+1, 1))}
              className="p-2 rounded-xl hover:bg-gray-100 transition-all">
              <ChevronRight size={18}/>
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 border-b border-gray-100">
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs font-bold text-gray-400 py-2">{d}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7">
            {grid.map((day, idx) => {
              const dayEvents = day ? getEventsForDay(day) : []
              const isToday = day && new Date(year, month, day).toDateString() === new Date().toDateString()
              const isSelected = selectedDay && day && new Date(year, month, day).toDateString() === selectedDay.toDateString()
              return (
                <div key={idx}
                  onClick={() => day && setSelectedDay(new Date(year, month, day))}
                  className={`min-h-24 p-1.5 border-b border-r border-gray-50 cursor-pointer transition-all ${
                    day ? 'hover:bg-yellow-50' : 'bg-gray-50/50'
                  } ${isSelected ? 'bg-yellow-50 ring-2 ring-yellow-300 ring-inset' : ''}`}>
                  {day && (
                    <>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold mb-1 ${
                        isToday ? 'text-white' : 'text-gray-700'
                      }`} style={isToday ? {background:'#c9a84c'} : {}}>
                        {day}
                      </div>
                      <div className="space-y-0.5">
                        {dayEvents.slice(0,3).map(e => {
                          const tc = TYPE_CONFIG[e.type as EventType]
                          return (
                            <div key={e.id}
                              className="text-xs px-1.5 py-0.5 rounded-lg font-medium truncate"
                              style={{background:tc.bg, color:tc.color}}>
                              {e.titre}
                            </div>
                          )
                        })}
                        {dayEvents.length > 3 && (
                          <div className="text-xs text-gray-400 pl-1">+{dayEvents.length-3} autre(s)</div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Selected day events */}
      {view === 'month' && selectedDay && (() => {
        const dayEvts = getEventsForDay(selectedDay.getDate())
        if (!dayEvts.length) return null
        return (
          <div className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <h3 className="font-bold text-gray-700 mb-3 text-sm">
              📅 {selectedDay.toLocaleDateString('fr-DZ', {weekday:'long', day:'numeric', month:'long'})}
            </h3>
            <div className="space-y-2">
              {dayEvts.map(e => <EventCard key={e.id} event={e} onEdit={() => {setEditEvent(e);setShowForm(true)}} onDelete={() => deleteEvent(e.id)} onStatut={updateStatut}/>)}
            </div>
          </div>
        )
      })()}

      {/* ── UPCOMING VIEW ── */}
      {view === 'upcoming' && (
        <div className="space-y-3">
          {upcomingEvents.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <Calendar size={48} className="mx-auto mb-3 text-gray-200"/>
              <p className="font-bold text-gray-500">Aucun événement à venir</p>
              <p className="text-sm text-gray-400 mt-1">Ajoutez des événements pour les voir ici</p>
            </div>
          ) : upcomingEvents.map(e => (
            <EventCard key={e.id} event={e} onEdit={() => {setEditEvent(e);setShowForm(true)}} onDelete={() => deleteEvent(e.id)} onStatut={updateStatut} showDate/>
          ))}
        </div>
      )}

      {/* ── LIST VIEW ── */}
      {view === 'list' && (
        <div className="space-y-3">
          {events.filter(e => filterType === 'all' || e.type === filterType).length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
              <Calendar size={48} className="mx-auto mb-3 text-gray-200"/>
              <p className="font-bold text-gray-500">Aucun événement</p>
            </div>
          ) : events
            .filter(e => filterType === 'all' || e.type === filterType)
            .sort((a,b) => new Date(b.date_debut).getTime() - new Date(a.date_debut).getTime())
            .map(e => (
              <EventCard key={e.id} event={e} onEdit={() => {setEditEvent(e);setShowForm(true)}} onDelete={() => deleteEvent(e.id)} onStatut={updateStatut} showDate/>
            ))
          }
        </div>
      )}

      {/* Event Form Modal */}
      {showForm && (
        <EventFormModal
          event={editEvent}
          profile={profile}
          onClose={() => { setShowForm(false); setEditEvent(null) }}
          onSaved={loadEvents}
        />
      )}
    </div>
  )
}

// ── Event Card ───────────────────────────────────────────────
function EventCard({ event: e, onEdit, onDelete, onStatut, showDate = false }: {
  event: any; onEdit: () => void; onDelete: () => void;
  onStatut: (id: string, s: Statut) => void; showDate?: boolean
}) {
  const tc = TYPE_CONFIG[e.type as EventType] || TYPE_CONFIG.autre
  const sc = STATUT_CONFIG[e.statut as Statut] || STATUT_CONFIG.planifie

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex items-start gap-4 hover:shadow-md transition-all">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{background:tc.bg}}>
        <tc.icon size={18} style={{color:tc.color}}/>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-gray-800">{e.titre}</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{background:tc.bg, color:tc.color}}>{tc.label}</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold" style={{background:sc.bg, color:sc.color}}>{sc.label}</span>
        </div>
        {e.description && <p className="text-xs text-gray-500 mt-0.5">{e.description}</p>}
        <div className="flex items-center gap-4 mt-1 text-xs text-gray-400 flex-wrap">
          {showDate && <span className="flex items-center gap-1"><Clock size={11}/>{new Date(e.date_debut).toLocaleDateString('fr-DZ', {weekday:'short', day:'numeric', month:'short'})}</span>}
          {e.date_fin && <span>→ {new Date(e.date_fin).toLocaleDateString('fr-DZ')}</span>}
          {e.record_nom && <span>🌱 {e.record_nom}</span>}
          {e.rappel_jours && <span className="flex items-center gap-1"><Bell size={10}/> Rappel {e.rappel_jours}j avant</span>}
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        {e.statut === 'planifie' && (
          <button onClick={() => onStatut(e.id, 'en_cours')}
            className="p-1.5 rounded-lg hover:bg-amber-50 text-amber-500" title="Démarrer">
            <Clock size={14}/>
          </button>
        )}
        {e.statut === 'en_cours' && (
          <button onClick={() => onStatut(e.id, 'termine')}
            className="p-1.5 rounded-lg hover:bg-green-50 text-green-500" title="Terminer">
            <Check size={14}/>
          </button>
        )}
        <button onClick={onEdit} className="p-1.5 rounded-lg hover:bg-yellow-50" style={{color:'#c9a84c'}}><Edit2 size={14}/></button>
        <button onClick={onDelete} className="p-1.5 rounded-lg hover:bg-red-50 text-red-400"><Trash2 size={14}/></button>
      </div>
    </div>
  )
}

// ── Event Form Modal ─────────────────────────────────────────
function EventFormModal({ event, profile, onClose, onSaved }: {
  event: any; profile: any; onClose: () => void; onSaved: () => void
}) {
  const supabase = createClient()
  const isEdit = event?.id
  const [form, setForm] = useState({
    titre:       event?.titre       || '',
    description: event?.description || '',
    type:        event?.type        || 'semence',
    secteur:     event?.secteur     || '',
    record_nom:  event?.record_nom  || '',
    date_debut:  event?.date_debut  || new Date().toISOString().slice(0,10),
    date_fin:    event?.date_fin    || '',
    rappel_jours: event?.rappel_jours ?? 3,
    statut:      event?.statut      || 'planifie',
  })
  const [saving, setSaving] = useState(false)
  const u = (f: string, v: any) => setForm(p => ({...p, [f]: v}))

  const handleSave = async () => {
    if (!form.titre.trim()) { toast.error('Titre requis'); return }
    setSaving(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecté')
      const payload = { ...form, user_id: user.id, wilaya: profile?.wilaya, updated_at: new Date().toISOString() }
      if (isEdit) {
        const { error } = await supabase.from('calendrier_events').update(payload).eq('id', event.id)
        if (error) throw error
      } else {
        const { error } = await supabase.from('calendrier_events').insert(payload)
        if (error) throw error
      }
      toast.success(isEdit ? '✅ Événement modifié !' : '✅ Événement créé !')
      onSaved(); onClose()
    } catch (err: any) { toast.error('❌ ' + err.message)
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.6)'}}>
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b" style={{borderColor:'rgba(201,168,76,.2)'}}>
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <Calendar size={18} style={{color:'#c9a84c'}}/>
            {isEdit ? 'Modifier événement' : 'Nouvel événement'}
          </h2>
          <button onClick={onClose}><X size={20} className="text-gray-400 hover:text-gray-600"/></button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Titre *</label>
            <input value={form.titre} onChange={e => u('titre', e.target.value)}
              placeholder="Ex: Semis blé dur, Récolte tomate..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Type</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(TYPE_CONFIG).map(([v, c]) => (
                <button key={v} type="button" onClick={() => u('type', v)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl border-2 text-xs font-semibold transition-all"
                  style={{
                    borderColor: form.type === v ? c.color : '#e5e7eb',
                    background:  form.type === v ? c.bg : 'white',
                    color:       form.type === v ? c.color : '#6b7280',
                  }}>
                  <c.icon size={13}/> {c.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Description</label>
            <textarea value={form.description} onChange={e => u('description', e.target.value)}
              rows={2} placeholder="Détails, notes..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 resize-none"/>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Date début *</label>
              <input type="date" value={form.date_debut} onChange={e => u('date_debut', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Date fin</label>
              <input type="date" value={form.date_fin} onChange={e => u('date_fin', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Rappel (jours avant)</label>
              <input type="number" min="0" max="30" value={form.rappel_jours} onChange={e => u('rappel_jours', parseInt(e.target.value))}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 mb-1.5">Statut</label>
              <select value={form.statut} onChange={e => u('statut', e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm bg-white focus:outline-none">
                {Object.entries(STATUT_CONFIG).map(([v,c]) => <option key={v} value={v}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">Exploitation liée (optionnel)</label>
            <input value={form.record_nom} onChange={e => u('record_nom', e.target.value)}
              placeholder="Nom de l'exploitation..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
          </div>
        </div>

        <div className="px-6 py-4 border-t flex justify-end gap-3" style={{borderColor:'rgba(201,168,76,.2)'}}>
          <button onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50">
            Annuler
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
            style={{background:'#c9a84c', color:'#0d2b1a'}}>
            {saving ? 'Enregistrement...' : isEdit ? '✏️ Modifier' : '+ Créer'}
          </button>
        </div>
      </div>
    </div>
  )
}
