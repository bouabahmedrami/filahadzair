'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Carrot, Beef, Wheat, TrendingUp, MapPin, RefreshCw, BarChart2, Package } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid,
} from 'recharts'

const COLORS = ['#f97316','#b45309','#ca8a04','#16a34a','#0369a1','#6366f1','#e11d48','#0d9488','#d97706','#7c3aed']

type FilterLevel = 'national' | 'wilaya' | 'commune'

export default function StatistiquesPage() {
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [produits, setProduits] = useState<any[]>([])
  const [produitsTab, setProduitsTab] = useState<'categorie'|'top'>('categorie')
  const [refreshing, setRefreshing] = useState(false)

  // Filter state
  const [filterLevel, setFilterLevel] = useState<FilterLevel>('national')
  const [selectedWilaya, setSelectedWilaya] = useState('')
  const [selectedCommune, setSelectedCommune] = useState('')
  const [activeTab, setActiveTab] = useState<'vue'|'cultures'|'elevage'|'cereales'>('vue')

  // Raw data
  const [cultures, setCultures] = useState<any[]>([])
  const [elevages, setElevages] = useState<any[]>([])
  const [cereales, setCereales] = useState<any[]>([])

  // Derived lists
  const wilayas = Array.from(new Set([...cultures, ...elevages, ...cereales].map((r:any) => r.wilaya).filter(Boolean))).sort()
  const communes = Array.from(new Set(
    [...cultures, ...elevages, ...cereales]
      .filter((r:any) => !selectedWilaya || r.wilaya === selectedWilaya)
      .map((r:any) => r.commune).filter(Boolean)
  )).sort()

  const loadData = async () => {
    setRefreshing(true)
    const [c, e, cer, prod] = await Promise.all([
      supabase.from('cultures_maraicheres').select('*'),
      supabase.from('elevage_new').select('*'),
      supabase.from('cereales').select('*'),
      supabase.from('exploitation_produits').select('*'),
    ])
    setCultures(c.data || [])
    setElevages(e.data || [])
    setCereales(cer.data || [])
    setProduits(prod.data || [])
    setLoading(false)
    setRefreshing(false)
  }

  useEffect(() => { loadData() }, [])

  // Filter data based on level
  const filterData = (data: any[]) => {
    if (filterLevel === 'wilaya' && selectedWilaya) return data.filter(r => r.wilaya === selectedWilaya)
    if (filterLevel === 'commune' && selectedCommune) return data.filter(r => r.commune === selectedCommune)
    return data
  }

  const fCultures = filterData(cultures)
  const fElevages = filterData(elevages)
  const fCereales = filterData(cereales)

  // Global stats
  const totalCultures = fCultures.length
  const totalElevage = fElevages.length
  const totalCereales = fCereales.length
  const supCultures = fCultures.reduce((s, r) => s + (parseFloat(r.superficie) || 0), 0)
  const supCereales = fCereales.reduce((s, r) => s + (parseFloat(r.superficie) || 0), 0)
  const totalTetes = fElevages.reduce((s, r) => s + (parseInt(r.nombre_tetes) || 0), 0)
  const prodCultures = fCultures.reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0)
  const prodElevage = fElevages.reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0)
  const prodCereales = fCereales.reduce((s, r) => s + (parseFloat(r.production_3mois) || 0), 0)

  // By wilaya charts
  const byWilaya = () => {
    const map: Record<string, {wilaya:string;cultures:number;elevage:number;cereales:number;superficie:number;tetes:number}> = {}
    const add = (r: any, type: string) => {
      if (!r.wilaya) return
      if (!map[r.wilaya]) map[r.wilaya] = {wilaya:r.wilaya,cultures:0,elevage:0,cereales:0,superficie:0,tetes:0}
      if (type==='cultures') { map[r.wilaya].cultures++; map[r.wilaya].superficie += parseFloat(r.superficie)||0 }
      if (type==='elevage')  { map[r.wilaya].elevage++;  map[r.wilaya].tetes += parseInt(r.nombre_tetes)||0 }
      if (type==='cereales') { map[r.wilaya].cereales++; map[r.wilaya].superficie += parseFloat(r.superficie)||0 }
    }
    cultures.forEach(r => add(r,'cultures'))
    elevages.forEach(r => add(r,'elevage'))
    cereales.forEach(r => add(r,'cereales'))
    return Object.values(map).sort((a,b) => (b.cultures+b.elevage+b.cereales)-(a.cultures+a.elevage+a.cereales))
  }

  // By commune charts
  const byCommune = () => {
    const map: Record<string, {commune:string;cultures:number;elevage:number;cereales:number;production:number}> = {}
    const src = filterLevel === 'wilaya' && selectedWilaya
      ? { c: fCultures, e: fElevages, cer: fCereales }
      : { c: cultures, e: elevages, cer: cereales }
    const add = (r: any, type: string) => {
      if (!r.commune) return
      if (!map[r.commune]) map[r.commune] = {commune:r.commune,cultures:0,elevage:0,cereales:0,production:0}
      if (type==='cultures') { map[r.commune].cultures++; map[r.commune].production += parseFloat(r.production_3mois)||0 }
      if (type==='elevage')  { map[r.commune].elevage++; map[r.commune].production += parseFloat(r.production_3mois)||0 }
      if (type==='cereales') { map[r.commune].cereales++; map[r.commune].production += parseFloat(r.production_3mois)||0 }
    }
    src.c.forEach(r => add(r,'cultures'))
    src.e.forEach(r => add(r,'elevage'))
    src.cer.forEach(r => add(r,'cereales'))
    return Object.values(map).sort((a,b) => (b.cultures+b.elevage+b.cereales)-(a.cultures+a.elevage+a.cereales)).slice(0,12)
  }

  // Cultures by espece
  const culturesByEspece = () => {
    const map: Record<string,{name:string;count:number;production:number}> = {}
    fCultures.forEach(r => {
      if (!r.espece) return
      if (!map[r.espece]) map[r.espece] = {name:r.espece,count:0,production:0}
      map[r.espece].count++
      map[r.espece].production += parseFloat(r.production_3mois)||0
    })
    return Object.values(map).sort((a,b)=>b.count-a.count)
  }

  // Elevage by type
  const elevageByType = () => {
    const map: Record<string,{name:string;count:number;tetes:number;production:number}> = {}
    fElevages.forEach(r => {
      if (!r.type_elevage) return
      if (!map[r.type_elevage]) map[r.type_elevage] = {name:r.type_elevage,count:0,tetes:0,production:0}
      map[r.type_elevage].count++
      map[r.type_elevage].tetes += parseInt(r.nombre_tetes)||0
      map[r.type_elevage].production += parseFloat(r.production_3mois)||0
    })
    return Object.values(map)
  }

  // Cereales by espece
  const cerealesByEspece = () => {
    const map: Record<string,{name:string;count:number;superficie:number;production:number}> = {}
    fCereales.forEach(r => {
      if (!r.espece) return
      if (!map[r.espece]) map[r.espece] = {name:r.espece,count:0,superficie:0,production:0}
      map[r.espece].count++
      map[r.espece].superficie += parseFloat(r.superficie)||0
      map[r.espece].production += parseFloat(r.production_3mois)||0
    })
    return Object.values(map).sort((a,b)=>b.superficie-a.superficie)
  }

  const wilayaData = byWilaya()
  const communeData = byCommune()

  const STAT_CARDS = [
    { label:'Légumes & Fruits', value:totalCultures, sub:`${supCultures.toFixed(1)} ha`, icon:Carrot, color:'#f97316', bg:'#fff7ed' },
    { label:'Élevage', value:`${totalTetes} têtes`, sub:`${totalElevage} exploit.`, icon:Beef, color:'#b45309', bg:'#fef3c7' },
    { label:'Céréales', value:totalCereales, sub:`${supCereales.toFixed(1)} ha`, icon:Wheat, color:'#a16207', bg:'#fefce8' },
    { label:'Production / 3 mois', value:`${(prodCultures+prodElevage+prodCereales).toFixed(0)} T`, sub:'toutes filières', icon:TrendingUp, color:'#0d2b1a', bg:'#f0fdf4' },
  ]

  const TABS = [
    {v:'vue',l:'Vue globale', icon:BarChart2},
    {v:'cultures',l:'Légumes & Fruits', icon:Carrot},
    {v:'elevage',l:'Élevage', icon:Beef},
    {v:'cereales',l:'Céréales', icon:Wheat},
  ]

  const filterLabel =
    filterLevel==='commune' && selectedCommune ? `Commune : ${selectedCommune}` :
    filterLevel==='wilaya' && selectedWilaya ? `Wilaya : ${selectedWilaya}` :
    'National — toutes wilayas'

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
            <BarChart2 size={26} style={{color:'#c9a84c'}}/> Statistiques & Analyses
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">{filterLabel}</p>
        </div>
        <button onClick={loadData} disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200 bg-white hover:bg-gray-50 transition-all">
          <RefreshCw size={14} className={refreshing?'animate-spin':''}/> Actualiser
        </button>
      </div>

      {/* ── FILTER BAR ── */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="text-sm font-semibold text-gray-600 flex items-center gap-1.5"><MapPin size={14}/> Filtrer par :</span>

          {/* Level buttons */}
          {(['national','wilaya','commune'] as FilterLevel[]).map(lvl => (
            <button key={lvl} onClick={() => { setFilterLevel(lvl); if(lvl==='national'){setSelectedWilaya('');setSelectedCommune('')} }}
              className="px-4 py-1.5 rounded-xl text-sm font-semibold border-2 transition-all capitalize"
              style={{
                borderColor: filterLevel===lvl?'#c9a84c':'#e5e7eb',
                background: filterLevel===lvl?'rgba(201,168,76,.12)':'white',
                color: filterLevel===lvl?'#0d2b1a':'#6b7280',
              }}>
              {lvl==='national'?'🇩🇿 National':lvl==='wilaya'?'📍 Wilaya':'🏘️ Commune'}
            </button>
          ))}

          {/* Wilaya selector */}
          {(filterLevel==='wilaya'||filterLevel==='commune') && (
            <select value={selectedWilaya}
              onChange={e=>{setSelectedWilaya(e.target.value);setSelectedCommune('')}}
              className="px-3 py-1.5 rounded-xl border-2 border-yellow-300 text-sm font-medium focus:outline-none bg-yellow-50">
              <option value="">Sélectionner wilaya...</option>
              {wilayas.map(w=><option key={w}>{w}</option>)}
            </select>
          )}

          {/* Commune selector */}
          {filterLevel==='commune' && selectedWilaya && (
            <select value={selectedCommune} onChange={e=>setSelectedCommune(e.target.value)}
              className="px-3 py-1.5 rounded-xl border-2 border-orange-300 text-sm font-medium focus:outline-none bg-orange-50">
              <option value="">Sélectionner commune...</option>
              {communes.map(c=><option key={c}>{c}</option>)}
            </select>
          )}

          {(selectedWilaya||selectedCommune) && (
            <button onClick={()=>{setFilterLevel('national');setSelectedWilaya('');setSelectedCommune('')}}
              className="text-xs text-red-500 hover:text-red-700 px-3 py-1.5 rounded-xl border border-red-200 hover:bg-red-50">
              ✕ Réinitialiser
            </button>
          )}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {loading ? Array(4).fill(0).map((_,i)=>(
          <div key={i} className="bg-white rounded-2xl p-5 animate-pulse h-28 border border-gray-100"/>
        )) : STAT_CARDS.map(card=>(
          <div key={card.label} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style={{background:card.bg}}>
              <card.icon size={20} style={{color:card.color}}/>
            </div>
            <div className="text-2xl font-extrabold" style={{color:'#0d2b1a'}}>{card.value}</div>
            <div className="text-sm font-semibold text-gray-700">{card.label}</div>
            <div className="text-xs text-gray-400">{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap">
        {TABS.map(t=>(
          <button key={t.v} onClick={()=>setActiveTab(t.v as any)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold border-2 transition-all"
            style={{
              borderColor:activeTab===t.v?'#c9a84c':'#e5e7eb',
              background:activeTab===t.v?'rgba(201,168,76,.12)':'white',
              color:activeTab===t.v?'#0d2b1a':'#6b7280',
            }}>
            <t.icon size={14}/>{t.l}
          </button>
        ))}
      </div>

      {/* ── VUE GLOBALE ── */}
      {activeTab==='vue' && (
        <div className="space-y-4">
          {/* By wilaya */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><MapPin size={16} style={{color:'#c9a84c'}}/> Répartition par Wilaya</h2>
            {wilayaData.length===0
              ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
              : <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={wilayaData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                    <XAxis dataKey="wilaya" tick={{fontSize:11}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Legend/>
                    <Bar dataKey="cultures" name="Légumes & Fruits" fill="#f97316" radius={[4,4,0,0]}/>
                    <Bar dataKey="elevage"  name="Élevage"           fill="#b45309" radius={[4,4,0,0]}/>
                    <Bar dataKey="cereales" name="Céréales"           fill="#ca8a04" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>

          {/* By commune */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <MapPin size={16} style={{color:'#c9a84c'}}/>
              Répartition par Commune {selectedWilaya?`— ${selectedWilaya}`:''}
            </h2>
            {communeData.length===0
              ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
              : <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={communeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                    <XAxis dataKey="commune" tick={{fontSize:11}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Legend/>
                    <Bar dataKey="cultures" name="Légumes & Fruits" fill="#f97316" radius={[4,4,0,0]}/>
                    <Bar dataKey="elevage"  name="Élevage"           fill="#b45309" radius={[4,4,0,0]}/>
                    <Bar dataKey="cereales" name="Céréales"           fill="#ca8a04" radius={[4,4,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>

          {/* Production pie */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4">Part de production / 3 mois</h2>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={[
                    {name:'Légumes & Fruits', value: parseFloat(prodCultures.toFixed(0))},
                    {name:'Élevage',           value: parseFloat(prodElevage.toFixed(0))},
                    {name:'Céréales',           value: parseFloat(prodCereales.toFixed(0))},
                  ]} dataKey="value" cx="50%" cy="50%" outerRadius={75} label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`}>
                    <Cell fill="#f97316"/><Cell fill="#b45309"/><Cell fill="#ca8a04"/>
                  </Pie>
                  <Tooltip/>
                </PieChart>
              </ResponsiveContainer>
            </div>

            {/* Wilaya table */}
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm overflow-x-auto">
              <h2 className="font-bold text-gray-800 mb-4">Tableau récapitulatif par wilaya</h2>
              <table className="w-full text-xs">
                <thead><tr style={{background:'#f9fafb'}}>
                  {['Wilaya','Cultures','Élevage','Céréales','Superficie (ha)','Têtes'].map(h=>(
                    <th key={h} className="px-3 py-2 text-left font-semibold text-gray-500">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {wilayaData.slice(0,8).map((r,i)=>(
                    <tr key={r.wilaya} className={i%2===0?'bg-white':'bg-gray-50'}>
                      <td className="px-3 py-2 font-semibold text-gray-800">{r.wilaya}</td>
                      <td className="px-3 py-2 text-orange-600 font-bold">{r.cultures}</td>
                      <td className="px-3 py-2 text-amber-700 font-bold">{r.elevage}</td>
                      <td className="px-3 py-2 text-yellow-700 font-bold">{r.cereales}</td>
                      <td className="px-3 py-2 text-blue-600">{r.superficie.toFixed(1)}</td>
                      <td className="px-3 py-2 text-gray-600">{r.tetes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── CULTURES ── */}
      {activeTab==='cultures' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Carrot size={16} className="text-orange-500"/> Espèces cultivées</h2>
              {culturesByEspece().length===0
                ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
                : <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={culturesByEspece()} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`}>
                        {culturesByEspece().map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                      </Pie>
                      <Tooltip/>
                    </PieChart>
                  </ResponsiveContainer>
              }
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4">Production par espèce (T/3mois)</h2>
              {culturesByEspece().length===0
                ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
                : <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={culturesByEspece()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                      <XAxis dataKey="name" tick={{fontSize:10}}/>
                      <YAxis tick={{fontSize:11}}/>
                      <Tooltip/>
                      <Bar dataKey="production" name="Production (T)" fill="#f97316" radius={[6,6,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
              }
            </div>
          </div>
          {/* Commune breakdown for cultures */}
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4">Légumes & Fruits par commune</h2>
            {communeData.length===0
              ? <div className="h-40 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
              : <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={communeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                    <XAxis dataKey="commune" tick={{fontSize:11}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Bar dataKey="cultures" name="Légumes & Fruits" fill="#f97316" radius={[6,6,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>
        </div>
      )}

      {/* ── ELEVAGE ── */}
      {activeTab==='elevage' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Beef size={16} className="text-amber-700"/> Têtes par type</h2>
              {elevageByType().length===0
                ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
                : <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={elevageByType()} dataKey="tetes" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name,value})=>`${name}: ${value}`}>
                        {elevageByType().map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                      </Pie>
                      <Tooltip/>
                    </PieChart>
                  </ResponsiveContainer>
              }
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4">Production élevage (T/3mois)</h2>
              {elevageByType().length===0
                ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
                : <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={elevageByType()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                      <XAxis dataKey="name" tick={{fontSize:11}}/>
                      <YAxis tick={{fontSize:11}}/>
                      <Tooltip/>
                      <Bar dataKey="production" name="Production (T)" fill="#b45309" radius={[6,6,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
              }
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4">Élevage par commune</h2>
            {communeData.length===0
              ? <div className="h-40 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
              : <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={communeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                    <XAxis dataKey="commune" tick={{fontSize:11}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Bar dataKey="elevage" name="Élevage" fill="#b45309" radius={[6,6,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>
        </div>
      )}

      {/* ── CEREALES ── */}
      {activeTab==='cereales' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Wheat size={16} className="text-yellow-600"/> Superficie par espèce (ha)</h2>
              {cerealesByEspece().length===0
                ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
                : <ResponsiveContainer width="100%" height={220}>
                    <BarChart data={cerealesByEspece()}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                      <XAxis dataKey="name" tick={{fontSize:11}}/>
                      <YAxis tick={{fontSize:11}}/>
                      <Tooltip/>
                      <Bar dataKey="superficie" name="Superficie (ha)" fill="#ca8a04" radius={[6,6,0,0]}/>
                    </BarChart>
                  </ResponsiveContainer>
              }
            </div>
            <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-800 mb-4">Production céréales (T/3mois)</h2>
              {cerealesByEspece().length===0
                ? <div className="h-48 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
                : <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie data={cerealesByEspece()} dataKey="production" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({name,percent})=>`${name} ${(percent*100).toFixed(0)}%`}>
                        {cerealesByEspece().map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]}/>)}
                      </Pie>
                      <Tooltip/>
                    </PieChart>
                  </ResponsiveContainer>
              }
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <h2 className="font-bold text-gray-800 mb-4">Céréales par commune</h2>
            {communeData.length===0
              ? <div className="h-40 flex items-center justify-center text-gray-300 text-sm">Aucune donnée</div>
              : <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={communeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6"/>
                    <XAxis dataKey="commune" tick={{fontSize:11}}/>
                    <YAxis tick={{fontSize:11}}/>
                    <Tooltip/>
                    <Bar dataKey="cereales" name="Céréales" fill="#ca8a04" radius={[6,6,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>
        </div>
      )}
      {/* Produits section */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-800 flex items-center gap-2">
            <Package size={18} style={{color:'#7c3aed'}}/> Produits par exploitation
          </h2>
          <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
            {[{id:'categorie',label:'Par catégorie'},{id:'top',label:'Top produits'}].map(t=>(
              <button key={t.id} onClick={()=>setProduitsTab(t.id as any)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{background:produitsTab===t.id?'white':'transparent',color:produitsTab===t.id?'#0d2b1a':'#6b7280',boxShadow:produitsTab===t.id?'0 1px 3px rgba(0,0,0,0.1)':'none'}}>
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <ProduitsContent produits={produits} tab={produitsTab}/>
      </div>
    </div>
  )
}

function ProduitsContent({ produits, tab }: { produits: any[], tab: string }) {
  if (produits.length === 0) return (
    <div className="text-center py-10 text-gray-300">
      <Package size={40} className="mx-auto mb-2 opacity-30"/>
      <p className="text-sm">Aucun produit enregistré</p>
    </div>
  )
  if (tab === 'categorie') {
    const byCat: Record<string,{count:number,qte:number,valeur:number}> = {}
    produits.forEach(p => {
      const k = p.categorie || 'Non classé'
      if (!byCat[k]) byCat[k] = {count:0,qte:0,valeur:0}
      byCat[k].count++
      byCat[k].qte += parseFloat(p.quantite)||0
      byCat[k].valeur += (parseFloat(p.quantite)||0)*(parseFloat(p.prix_unitaire)||0)
    })
    const data = Object.entries(byCat).map(([cat,v])=>({cat,...v})).sort((a,b)=>b.count-a.count)
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-gray-100">
            {['Catégorie','Produits','Qté totale','Valeur (DA)'].map(h=>(
              <th key={h} className="px-4 py-2 text-left text-xs font-semibold text-gray-500">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {data.map((d,i)=>(
              <tr key={d.cat} className={i%2===0?'bg-white':'bg-gray-50'}>
                <td className="px-4 py-2.5 font-semibold text-gray-800">{d.cat}</td>
                <td className="px-4 py-2.5"><span className="px-2 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700">{d.count}</span></td>
                <td className="px-4 py-2.5 text-gray-600">{d.qte.toLocaleString('fr-DZ')}</td>
                <td className="px-4 py-2.5 font-bold text-green-600">{d.valeur>0?d.valeur.toLocaleString('fr-DZ')+' DA':'—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  const top = [...produits].sort((a,b)=>(parseFloat(b.quantite)||0)-(parseFloat(a.quantite)||0)).slice(0,15)
  return (
    <div className="space-y-2">
      {top.map((p,i)=>(
        <div key={p.id} className="flex items-center gap-3 px-3 py-2 rounded-xl hover:bg-gray-50">
          <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
            style={{background:'#7c3aed'}}>{i+1}</span>
          <div className="flex-1">
            <span className="font-semibold text-gray-800 text-sm">{p.nom_produit}</span>
            {p.record_nom&&<span className="text-xs text-gray-400 ml-2">— {p.record_nom}</span>}
          </div>
          <span className="text-sm font-bold text-purple-700">{parseFloat(p.quantite||0).toLocaleString('fr-DZ')} {p.unite}</span>
          {p.prix_unitaire&&<span className="text-xs text-green-600">{((parseFloat(p.quantite)||0)*(parseFloat(p.prix_unitaire)||0)).toLocaleString('fr-DZ')} DA</span>}
        </div>
      ))}
    </div>
  )
}
