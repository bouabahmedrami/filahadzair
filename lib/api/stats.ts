// lib/api/stats.ts
import { createClient } from '@/lib/supabase/client'
import type { StatsDashboard } from '@/types'

export async function getDashboardStats(): Promise<StatsDashboard> {
  const supabase = createClient()
  const [parcelles, ruchers, elevage] = await Promise.all([
    supabase.from('parcelles').select('superficie, culture_principale, commune'),
    supabase.from('ruchers').select('nombre_ruches, commune'),
    supabase.from('elevage').select('nombre_tetes, commune'),
  ])
  const P = parcelles.data || []
  const R = ruchers.data || []
  const E = elevage.data || []
  const total_superficie = P.reduce((s, p) => s + (p.superficie || 0), 0)
  const total_ruches = R.reduce((s, r) => s + (r.nombre_ruches || 0), 0)
  const total_tetes = E.reduce((s, e) => s + (e.nombre_tetes || 0), 0)
  const cMap: Record<string, number> = {}
  P.forEach(p => { const c = p.culture_principale || 'Autre'; cMap[c] = (cMap[c]||0)+(p.superficie||0) })
  const repartition_cultures = Object.entries(cMap).map(([culture, superficie]) => ({ culture, superficie: Math.round(superficie*100)/100 }))
  const comMap: Record<string, { count: number; superficie: number }> = {}
  P.forEach(p => { if(!comMap[p.commune]) comMap[p.commune]={count:0,superficie:0}; comMap[p.commune].count++; comMap[p.commune].superficie+=p.superficie||0 })
  const parcelles_par_commune = Object.entries(comMap).map(([commune, s]) => ({ commune, ...s, superficie: Math.round(s.superficie*100)/100 })).sort((a,b)=>b.superficie-a.superficie)
  return { total_superficie: Math.round(total_superficie*100)/100, total_parcelles: P.length, total_ruchers: R.length, total_ruches, total_elevages: E.length, total_tetes, repartition_cultures, parcelles_par_commune }
}

function round(n: number) { return Math.round(n * 100) / 100 }

export interface FullStats {
  total_parcelles: number
  total_superficie: number
  superficie_par_type: { type: string; superficie: number; count: number }[]
  cultures_top: { culture: string; superficie: number; count: number }[]
  parcelles_par_wilaya: { wilaya: string; count: number; superficie: number }[]
  parcelles_par_commune: { commune: string; count: number; superficie: number }[]
  total_ruchers: number
  total_ruches: number
  ruches_par_type: { type: string; count: number; total_ruches: number }[]
  ruches_par_miel: { miel: string; count: number }[]
  ruchers_transhumants: number
  ruchers_fixes: number
  ruches_par_wilaya: { wilaya: string; ruchers: number; ruches: number }[]
  total_elevages: number
  total_tetes: number
  elevage_par_type: { type: string; count: number; tetes: number }[]
  races_bovines: { race: string; count: number; tetes: number }[]
  elevage_par_wilaya: { wilaya: string; elevages: number; tetes: number }[]
  total_paturage: number
  activite_mensuelle: { mois: string; parcelles: number; ruchers: number; elevages: number }[]
}

export async function getFullStats(): Promise<FullStats> {
  const supabase = createClient()
  const [parcelles, ruchers, elevage] = await Promise.all([
    supabase.from('parcelles').select('superficie, type, culture_principale, wilaya, commune, created_at'),
    supabase.from('ruchers').select('nombre_ruches, type_ruche, type_miel, transhumance, wilaya, commune, created_at'),
    supabase.from('elevage').select('nombre_tetes, type, race, superficie_paturage, wilaya, commune, created_at'),
  ])
  const P = parcelles.data || []
  const R = ruchers.data || []
  const E = elevage.data || []

  const total_superficie = P.reduce((s,p)=>s+(p.superficie||0),0)
  const typeMap: Record<string,{superficie:number;count:number}> = {}
  P.forEach(p=>{ if(!typeMap[p.type]) typeMap[p.type]={superficie:0,count:0}; typeMap[p.type].superficie+=p.superficie||0; typeMap[p.type].count++ })
  const superficie_par_type = Object.entries(typeMap).map(([type,v])=>({type,superficie:round(v.superficie),count:v.count})).sort((a,b)=>b.superficie-a.superficie)

  const cultureMap: Record<string,{superficie:number;count:number}> = {}
  P.forEach(p=>{ const c=p.culture_principale||'Non spécifiée'; if(!cultureMap[c]) cultureMap[c]={superficie:0,count:0}; cultureMap[c].superficie+=p.superficie||0; cultureMap[c].count++ })
  const cultures_top = Object.entries(cultureMap).map(([culture,v])=>({culture,superficie:round(v.superficie),count:v.count})).sort((a,b)=>b.superficie-a.superficie).slice(0,10)

  const wPMap: Record<string,{count:number;superficie:number}> = {}
  P.forEach(p=>{ if(!wPMap[p.wilaya]) wPMap[p.wilaya]={count:0,superficie:0}; wPMap[p.wilaya].count++; wPMap[p.wilaya].superficie+=p.superficie||0 })
  const parcelles_par_wilaya = Object.entries(wPMap).map(([wilaya,v])=>({wilaya,count:v.count,superficie:round(v.superficie)})).sort((a,b)=>b.superficie-a.superficie)

  const comMap: Record<string,{count:number;superficie:number}> = {}
  P.forEach(p=>{ if(!comMap[p.commune]) comMap[p.commune]={count:0,superficie:0}; comMap[p.commune].count++; comMap[p.commune].superficie+=p.superficie||0 })
  const parcelles_par_commune = Object.entries(comMap).map(([commune,v])=>({commune,count:v.count,superficie:round(v.superficie)})).sort((a,b)=>b.superficie-a.superficie).slice(0,10)

  const total_ruches = R.reduce((s,r)=>s+(r.nombre_ruches||0),0)
  const ruchers_transhumants = R.filter(r=>r.transhumance).length
  const typeRMap: Record<string,{count:number;total_ruches:number}> = {}
  R.forEach(r=>{ const t=r.type_ruche||'Non spécifié'; if(!typeRMap[t]) typeRMap[t]={count:0,total_ruches:0}; typeRMap[t].count++; typeRMap[t].total_ruches+=r.nombre_ruches||0 })
  const ruches_par_type = Object.entries(typeRMap).map(([type,v])=>({type,...v})).sort((a,b)=>b.total_ruches-a.total_ruches)
  const mielMap: Record<string,number> = {}
  R.forEach(r=>{ const m=r.type_miel||'Non spécifié'; mielMap[m]=(mielMap[m]||0)+1 })
  const ruches_par_miel = Object.entries(mielMap).map(([miel,count])=>({miel,count})).sort((a,b)=>b.count-a.count)
  const wRMap: Record<string,{ruchers:number;ruches:number}> = {}
  R.forEach(r=>{ if(!wRMap[r.wilaya]) wRMap[r.wilaya]={ruchers:0,ruches:0}; wRMap[r.wilaya].ruchers++; wRMap[r.wilaya].ruches+=r.nombre_ruches||0 })
  const ruches_par_wilaya = Object.entries(wRMap).map(([wilaya,v])=>({wilaya,...v})).sort((a,b)=>b.ruches-a.ruches)

  const total_tetes = E.reduce((s,e)=>s+(e.nombre_tetes||0),0)
  const total_paturage = E.reduce((s,e)=>s+(e.superficie_paturage||0),0)
  const typeEMap: Record<string,{count:number;tetes:number}> = {}
  E.forEach(e=>{ if(!typeEMap[e.type]) typeEMap[e.type]={count:0,tetes:0}; typeEMap[e.type].count++; typeEMap[e.type].tetes+=e.nombre_tetes||0 })
  const elevage_par_type = Object.entries(typeEMap).map(([type,v])=>({type,...v})).sort((a,b)=>b.tetes-a.tetes)
  const raceMap: Record<string,{count:number;tetes:number}> = {}
  E.forEach(e=>{ const r=e.race||'Non spécifiée'; if(!raceMap[r]) raceMap[r]={count:0,tetes:0}; raceMap[r].count++; raceMap[r].tetes+=e.nombre_tetes||0 })
  const races_bovines = Object.entries(raceMap).map(([race,v])=>({race,...v})).sort((a,b)=>b.tetes-a.tetes)
  const wEMap: Record<string,{elevages:number;tetes:number}> = {}
  E.forEach(e=>{ if(!wEMap[e.wilaya]) wEMap[e.wilaya]={elevages:0,tetes:0}; wEMap[e.wilaya].elevages++; wEMap[e.wilaya].tetes+=e.nombre_tetes||0 })
  const elevage_par_wilaya = Object.entries(wEMap).map(([wilaya,v])=>({wilaya,...v})).sort((a,b)=>b.tetes-a.tetes)

  const monthMap: Record<string,{parcelles:number;ruchers:number;elevages:number}> = {}
  const addM = (date:string, k:'parcelles'|'ruchers'|'elevages') => {
    const m = new Date(date).toLocaleDateString('fr-FR',{month:'short',year:'2-digit'})
    if(!monthMap[m]) monthMap[m]={parcelles:0,ruchers:0,elevages:0}
    monthMap[m][k]++
  }
  P.forEach(p=>p.created_at&&addM(p.created_at,'parcelles'))
  R.forEach(r=>r.created_at&&addM(r.created_at,'ruchers'))
  E.forEach(e=>e.created_at&&addM(e.created_at,'elevages'))
  const activite_mensuelle = Object.entries(monthMap).map(([mois,v])=>({mois,...v})).slice(-12)

  return {
    total_parcelles:P.length, total_superficie:round(total_superficie), superficie_par_type, cultures_top,
    parcelles_par_wilaya, parcelles_par_commune,
    total_ruchers:R.length, total_ruches, ruches_par_type, ruches_par_miel,
    ruchers_transhumants, ruchers_fixes:R.length-ruchers_transhumants, ruches_par_wilaya,
    total_elevages:E.length, total_tetes, elevage_par_type, races_bovines, elevage_par_wilaya,
    total_paturage:round(total_paturage), activite_mensuelle,
  }
}
