'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { Carrot, Beef, Wheat, Map, TrendingUp, Users, BarChart2, MapPin, Package } from 'lucide-react'
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'

const COLORS = ['#f97316','#b45309','#ca8a04','#0d9488','#6366f1','#e11d48','#16a34a','#0369a1']

export default function DashboardPage() {
  const { profile } = useAuth()
  const supabase = createClient()
  const router = useRouter()

  const [stats, setStats] = useState({
    totalCultures: 0, totalElevage: 0, totalCereales: 0,
    superficieCultures: 0, superficieCereales: 0, totalTetes: 0,
    productionCultures: 0, productionElevage: 0, productionCereales: 0,
    totalProduits: 0, valeurTotaleProduits: 0,
  })
  const [culturesData, setCulturesData] = useState<any[]>([])
  const [elevageData, setElevageData] = useState<any[]>([])
  const [cerealesData, setCerealesData] = useState<any[]>([])
  const [communesData, setCommunesData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [c, e, cer, prod] = await Promise.all([
        supabase.from('cultures_maraicheres').select('*'),
        supabase.from('elevage_new').select('*'),
        supabase.from('cereales').select('*'),
        supabase.from('exploitation_produits').select('quantite, prix_unitaire'),
      ])

      const cultures = c.data || []
      const elevages = e.data || []
      const cereales = cer.data || []

      // Stats
      const supCultures = cultures.reduce((s, r) => s + (parseFloat(r.superficie) || 0), 0)
      const supCereales = cereales.reduce((s, r) => s + (parseFloat(r.superficie) || 0), 0)
      const totalTetes = elevages.reduce((s, r) => s + (parseInt(r.nombre_tetes) || 0), 0)
      const prodCultures = cultures.reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0)
      const prodElevage = elevages.reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0)
      const prodCereales = cereales.reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0)
      const produits = prod.data || []
      const totalProduits = produits.length
      const valeurTotaleProduits = produits.reduce((s, p) => s + ((parseFloat(p.quantite)||0) * (parseFloat(p.prix_unitaire)||0)), 0)

      setStats({
        totalCultures: cultures.length, totalElevage: elevages.length, totalCereales: cereales.length,
        superficieCultures: supCultures, superficieCereales: supCereales, totalTetes,
        productionCultures: prodCultures, productionElevage: prodElevage, productionCereales: prodCereales,
        totalProduits, valeurTotaleProduits,
      })

      // Pie: cultures by espece
      const byEspece: Record<string,number> = {}
      cultures.forEach(r => { byEspece[r.espece] = (byEspece[r.espece]||0) + 1 })
      setCulturesData(Object.entries(byEspece).map(([name,value]) => ({name,value})))

      // Pie: elevage by type
      const byType: Record<string,number> = {}
      elevages.forEach(r => { byType[r.type_elevage] = (byType[r.type_elevage]||0) + (parseInt(r.nombre_tetes)||0) })
      setElevageData(Object.entries(byType).map(([name,value]) => ({name,value})))

      // Bar: cereales by espece + superficie
      const byCer: Record<string,number> = {}
      cereales.forEach(r => { byCer[r.espece] = (byCer[r.espece]||0) + (parseFloat(r.superficie)||0) })
      setCerealesData(Object.entries(byCer).map(([name,value]) => ({name, superficie: parseFloat(value.toFixed(2))})))

      // Communes bar
      const byCommune: Record<string, {cultures:number,elevage:number,cereales:number}> = {}
      const addCommune = (commune: string, type: 'cultures'|'elevage'|'cereales') => {
        if (!commune) return
        if (!byCommune[commune]) byCommune[commune] = {cultures:0,elevage:0,cereales:0}
        byCommune[commune][type]++
      }
      cultures.forEach(r => addCommune(r.commune,'cultures'))
      elevages.forEach(r => addCommune(r.commune,'elevage'))
      cereales.forEach(r => addCommune(r.commune,'cereales'))
      setCommunesData(Object.entries(byCommune).map(([commune,v]) => ({commune,...v})).slice(0,8))

    } finally { setLoading(false) }
  }

  const STAT_CARDS_BASE = [
    { label: 'Légumes & Fruits', value: stats.totalCultures, sub: `${stats.superficieCultures.toFixed(1)} ha total`, icon: Carrot, color: '#f97316', bg: '#fff7ed', href: '/dashboard/cultures' },
    { label: 'Élevage', value: stats.totalTetes + ' têtes', sub: `${stats.totalElevage} exploitations`, icon: Beef, color: '#b45309', bg: '#fef3c7', href: '/dashboard/elevage' },
    { label: 'Céréales', value: stats.totalCereales, sub: `${stats.superficieCereales.toFixed(1)} ha total`, icon: Wheat, color: '#a16207', bg: '#fefce8', href: '/dashboard/cereales' },
    { label: 'Production totale', value: (stats.productionCultures + stats.productionElevage + stats.productionCereales).toFixed(0) + ' T', sub: 'toutes cultures / 3 mois', icon: TrendingUp, color: '#0d2b1a', bg: '#f0fdf4', href: '/dashboard/statistiques' },
    { label: 'Produits enregistrés', value: stats.totalProduits, sub: stats.valeurTotaleProduits > 0 ? (stats.valeurTotaleProduits/1000).toFixed(0) + ' kDA valeur estimée' : 'tous secteurs', icon: Package, color: '#7c3aed', bg: '#ede9fe', href: '/dashboard/statistiques' },
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">
            Bonjour, {profile?.full_name?.split(' ')[0] || 'Ahmed'} 👋
          </h1>
          <p className="text-sm text-gray-500 mt-1">Aperçu de votre wilaya — {profile?.wilaya || '—'}</p>
        </div>
        <button onClick={() => router.push('/dashboard/map')}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow hover:scale-105 transition-all"
          style={{background:'#c9a84c', color:'#0d2b1a'}}>
          <Map size={16}/> Voir la carte
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {loading ? Array(4).fill(0).map((_,i) => (
          <div key={i} className="bg-white rounded-2xl p-5 animate-pulse h-28 border border-gray-100"/>
        )) : STAT_CARDS_BASE.map(card => (
          <button key={card.label} onClick={() => router.push(card.href)}
            className="bg-white rounded-2xl p-5 text-left border border-gray-100 shadow-sm hover:shadow-md transition-all hover:scale-[1.02]">
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{background:card.bg}}>
                <card.icon size={20} style={{color:card.color}}/>
              </div>
            </div>
            <div className="text-2xl font-extrabold" style={{color:'#0d2b1a'}}>{card.value}</div>
            <div className="text-sm font-semibold text-gray-700 mt-0.5">{card.label}</div>
            <div className="text-xs text-gray-400 mt-0.5">{card.sub}</div>
          </button>
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Cultures pie */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Carrot size={18} className="text-orange-500"/>
            <h2 className="font-bold text-gray-800">Répartition Légumes & Fruits</h2>
          </div>
          {culturesData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={culturesData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({name,percent}) => `${name} ${(percent*100).toFixed(0)}%`}>
                  {culturesData.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Pie>
                <Tooltip/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Elevage pie */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Beef size={18} className="text-amber-700"/>
            <h2 className="font-bold text-gray-800">Élevage — Têtes par type</h2>
          </div>
          {elevageData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie data={elevageData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={75} label={({name,value}) => `${name}: ${value}`}>
                  {elevageData.map((_,i) => <Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                </Pie>
                <Tooltip/>
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Cereales bar */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Wheat size={18} className="text-yellow-600"/>
            <h2 className="font-bold text-gray-800">Céréales — Superficie par espèce (ha)</h2>
          </div>
          {cerealesData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={cerealesData}>
                <XAxis dataKey="name" tick={{fontSize:11}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip/>
                <Bar dataKey="superficie" fill="#ca8a04" radius={[6,6,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* Communes bar */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <MapPin size={18} style={{color:'#0d2b1a'}}/>
            <h2 className="font-bold text-gray-800">Répartition par commune</h2>
          </div>
          {communesData.length === 0 ? (
            <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={communesData}>
                <XAxis dataKey="commune" tick={{fontSize:10}}/>
                <YAxis tick={{fontSize:11}}/>
                <Tooltip/>
                <Legend/>
                <Bar dataKey="cultures" name="Légumes & Fruits" fill="#f97316" radius={[4,4,0,0]}/>
                <Bar dataKey="elevage" name="Élevage" fill="#b45309" radius={[4,4,0,0]}/>
                <Bar dataKey="cereales" name="Céréales" fill="#ca8a04" radius={[4,4,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Production summary */}
      <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <BarChart2 size={18} style={{color:'#0d2b1a'}}/>
          <h2 className="font-bold text-gray-800">Production estimée / 3 mois</h2>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[
            {label:'Légumes & Fruits', value:stats.productionCultures, unit:'T', color:'#f97316', bg:'#fff7ed', icon:Carrot},
            {label:'Élevage', value:stats.productionElevage, unit:'T', color:'#b45309', bg:'#fef3c7', icon:Beef},
            {label:'Céréales', value:stats.productionCereales, unit:'T', color:'#a16207', bg:'#fefce8', icon:Wheat},
          ].map(item => (
            <div key={item.label} className="rounded-xl p-4 text-center" style={{background:item.bg}}>
              <item.icon size={24} className="mx-auto mb-2" style={{color:item.color}}/>
              <div className="text-2xl font-extrabold" style={{color:item.color}}>{item.value.toFixed(0)}</div>
              <div className="text-xs font-semibold text-gray-500">{item.unit} — {item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
