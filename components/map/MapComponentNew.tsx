'use client'

import { useEffect, useRef, useCallback, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { createClient } from '@/lib/supabase/client'
import { ALGERIA_CENTER, ALGERIA_ZOOM, WILAYAS, getCommunesByWilaya } from '@/lib/algeria'
import { useAuth } from '@/hooks/useAuth'
import { toast } from 'sonner'
import { X, Camera, Upload } from 'lucide-react'

delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const mkIcon = (color: string, emoji: string) => L.divIcon({
  html: `<div style="background:${color};width:36px;height:36px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;font-size:18px">${emoji}</div>`,
  className: '', iconSize: [36, 36], iconAnchor: [18, 18],
})

const ELEV_ICONS: Record<string, L.DivIcon> = {
  ovins: mkIcon('#b45309','🐑'), bovins: mkIcon('#92400e','🐄'),
  aquaculture: mkIcon('#0369a1','🐟'), aviculture: mkIcon('#dc2626','🐔'),
  apiculture: mkIcon('#eab308','🐝'),
}

const NATIONALITES = ['Algérienne','Marocaine','Tunisienne','Française','Espagnole','Italienne','Autre']
const ESP_LEG = ['Tomate','Pomme de terre','Oignon','Ail','Carotte','Courgette','Poivron','Piment','Aubergine','Concombre','Pastèque','Melon','Laitue','Chou','Haricot vert','Fève','Artichaut','Autre']
const ESP_FRU = ['Olive','Figue','Datte','Orange','Citron','Mandarine','Raisin','Abricot','Pêche','Prune','Pomme','Poire','Grenade','Amande','Pistache','Noix','Autre']
const ESP_CER = ['Blé dur','Blé tendre','Orge','Avoine','Maïs','Sorgho','Triticale','Seigle','Autre']
const TYPES_EL = [
  {v:'ovins',l:'🐑 Ovins',p:['Viande','Laine','Lait','Autre']},
  {v:'bovins',l:'🐄 Bovins',p:['Lait','Viande','Fromage','Beurre','Autre']},
  {v:'aquaculture',l:'🐟 Aquaculture',p:['Poisson frais','Surgelé','Autre']},
  {v:'aviculture',l:'🐔 Aviculture',p:['Œufs','Viande','Autre']},
  {v:'apiculture',l:'🐝 Apiculture',p:['Miel','Cire','Gelée royale','Autre']},
]
const RACES: Record<string,string[]> = {
  ovins:['Ouled Djellal','Hamra','Rembi',"D'man",'Barbarine','Autre'],
  bovins:['Locale (Cheurfa)','Brune de l\'Atlas','Holstein','Montbéliarde','Charolaise','Autre'],
  aquaculture:['Truite','Carpe','Bar','Daurade','Tilapia','Autre'],
  aviculture:['Poulet de chair','Poule pondeuse','Dinde','Canard','Autre'],
  apiculture:['Apis mellifera','Abeille locale','Autre'],
}

function calcAreaHa(geometry: any): number {
  if (!geometry || geometry.type !== 'Polygon') return 0
  const coords = geometry.coordinates[0]
  let area = 0
  for (let i = 0; i < coords.length - 1; i++) {
    const [x1,y1] = coords[i]; const [x2,y2] = coords[i+1]
    area += (x2-x1)*(y2+y1)
  }
  const m2 = Math.abs(area/2)*111319.9*111319.9*Math.cos(coords[0][1]*Math.PI/180)
  return parseFloat((m2/10000).toFixed(2))
}

type DrawMode = 'cultures'|'elevage'|'cereales'|null

interface Props {
  activeLayer: 'all'|'cultures'|'elevage'|'cereales'
  drawMode: DrawMode
  onDrawModeChange: (m: DrawMode) => void
  focusData?: {id:string; type:string} | null
  editData?: {id:string; type:string; data:any} | null
  falahFilter?: {name:string; ids: Record<string,string[]>} | null
}

const EMPTY_FORM = {
  nom:'', proprietaire:'', nationalite:'Algérienne', id_proprietaire:'',
  wilaya:'', commune:'', type:'Légume', espece:'', mode_calcul:'superficie',
  superficie:'', nombre_arbres:'', type_elevage:'ovins', race:'',
  nombre_tetes:'', produit_principal:'', superficie_paturage:'',
  variete:'', production_3mois:'', unite_production:'Tonne', notes:'',
}

export default function MapComponentNew({ activeLayer, drawMode, onDrawModeChange, focusData, editData, falahFilter }: Props) {
  const { profile } = useAuth()
  const supabase = createClient()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map|null>(null)
  const layerRefs = useRef<{
    cultures: L.FeatureGroup
    elevage: L.FeatureGroup
    cereales: L.FeatureGroup
    // map from record id → layer for focus
    index: Map<string, L.Layer>
  }|null>(null)

  const [modal, setModal] = useState<{type:DrawMode; geometry?:any; latlng?:L.LatLng; editRecord?:any}|null>(null)
  const [form, setForm] = useState<any>({...EMPTY_FORM})
  const [saving, setSaving] = useState(false)
  const [photoFile, setPhotoFile] = useState<File|null>(null)
  const [photoPreview, setPhotoPreview] = useState('')

  const f = (k: string, v: any) => setForm((p:any) => ({...p, [k]:v}))
  const communes = getCommunesByWilaya(form.wilaya)

  // ── popup HTML helpers ──────────────────────────────────────────────────────
  const culturePopup = (c: any) => `
    <div style="min-width:200px;font-family:sans-serif;line-height:1.5">
      <b style="color:#ea580c;font-size:14px">🥕 ${c.nom}</b><br/>
      <span style="font-size:12px;color:#374151">👤 ${c.proprietaire}${c.id_proprietaire?' · ID: '+c.id_proprietaire:''}</span><br/>
      <span style="font-size:12px;color:#6b7280">🌍 ${c.nationalite} &nbsp;|&nbsp; 🌱 ${c.espece} (${c.type})</span><br/>
      <span style="font-size:12px;color:#6b7280">📐 ${c.mode_calcul==='superficie'?(c.superficie||calcAreaHa(c.geometry))+' ha':c.nombre_arbres+' arbres'}</span><br/>
      <span style="font-size:12px;color:#6b7280">📦 ${c.production_3mois} ${c.unite_production} / 3 mois</span><br/>
      <span style="font-size:12px;color:#6b7280">📍 ${c.commune}, ${c.wilaya}</span><br/>
      <hr style="margin:5px 0;border-color:#f3f4f6"/>
      <span style="font-size:11px;color:#9ca3af">➕ ${c.created_by} — ${c.created_at?new Date(c.created_at).toLocaleString('fr-DZ'):''}</span>
    </div>`

  const elevagePopup = (e: any) => `
    <div style="min-width:200px;font-family:sans-serif;line-height:1.5">
      <b style="color:#b45309;font-size:14px">🐾 ${e.nom}</b><br/>
      <span style="font-size:12px;color:#374151">👤 ${e.proprietaire}${e.id_proprietaire?' · ID: '+e.id_proprietaire:''}</span><br/>
      <span style="font-size:12px;color:#6b7280">🌍 ${e.nationalite} &nbsp;|&nbsp; ${e.type_elevage}${e.race?' · '+e.race:''}</span><br/>
      <span style="font-size:12px;color:#6b7280">🔢 ${e.nombre_tetes} têtes &nbsp;|&nbsp; 📦 ${e.production_3mois} ${e.unite_production} / 3 mois</span><br/>
      <span style="font-size:12px;color:#6b7280">📍 ${e.commune}, ${e.wilaya}</span><br/>
      <hr style="margin:5px 0;border-color:#f3f4f6"/>
      <span style="font-size:11px;color:#9ca3af">➕ ${e.created_by} — ${e.created_at?new Date(e.created_at).toLocaleString('fr-DZ'):''}</span>
    </div>`

  const cerealePopup = (c: any) => `
    <div style="min-width:200px;font-family:sans-serif;line-height:1.5">
      <b style="color:#a16207;font-size:14px">🌾 ${c.nom}</b><br/>
      <span style="font-size:12px;color:#374151">👤 ${c.proprietaire}${c.id_proprietaire?' · ID: '+c.id_proprietaire:''}</span><br/>
      <span style="font-size:12px;color:#6b7280">🌍 ${c.nationalite} &nbsp;|&nbsp; ${c.espece}${c.variete?' · '+c.variete:''}</span><br/>
      <span style="font-size:12px;color:#6b7280">📐 ${c.superficie||calcAreaHa(c.geometry)} ha &nbsp;|&nbsp; 📦 ${c.production_3mois} ${c.unite_production} / 3 mois</span><br/>
      <span style="font-size:12px;color:#6b7280">📍 ${c.commune}, ${c.wilaya}</span><br/>
      <hr style="margin:5px 0;border-color:#f3f4f6"/>
      <span style="font-size:11px;color:#9ca3af">➕ ${c.created_by} — ${c.created_at?new Date(c.created_at).toLocaleString('fr-DZ'):''}</span>
    </div>`

  // ── load all data ────────────────────────────────────────────────────────────
  const loadAndRender = useCallback(async () => {
    if (!layerRefs.current || !mapRef.current) return
    const { cultures, elevage, cereales, index } = layerRefs.current
    cultures.clearLayers(); elevage.clearLayers(); cereales.clearLayers(); index.clear()

    const { data: cults } = await supabase.from('cultures_maraicheres').select('*')
    cults?.forEach(c => {
      if (!c.geometry) return
      const layer = L.geoJSON(c.geometry, { style:{color:'#ea580c',fillColor:'#f97316',fillOpacity:.4,weight:2} })
      layer.bindPopup(culturePopup(c), {maxWidth:280})
      cultures.addLayer(layer)
      index.set(c.id, layer)
    })

    const { data: elevs } = await supabase.from('elevage_new').select('*')
    elevs?.forEach(e => {
      if (!e.latitude||!e.longitude) return
      const icon = ELEV_ICONS[e.type_elevage]||mkIcon('#b45309','🐾')
      const m = L.marker([e.latitude,e.longitude],{icon}).bindPopup(elevagePopup(e),{maxWidth:280})
      elevage.addLayer(m)
      index.set(e.id, m)
    })

    const { data: cers } = await supabase.from('cereales').select('*')
    cers?.forEach(c => {
      if (!c.geometry) return
      const layer = L.geoJSON(c.geometry, { style:{color:'#a16207',fillColor:'#ca8a04',fillOpacity:.4,weight:2} })
      layer.bindPopup(cerealePopup(c), {maxWidth:280})
      cereales.addLayer(layer)
      index.set(c.id, layer)
    })
  }, [])

  // ── init map ─────────────────────────────────────────────────────────────────
  const baseTileRef = useRef<L.TileLayer | null>(null)
  const labelTileRef = useRef<L.TileLayer | null>(null)

  const BASEMAPS = [
    { id: 'esri',   label: 'Esri',   url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}' },
    { id: 'google', label: 'Google', url: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}' },
    { id: 'osm',    label: 'OSM',    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png' },
  ]
  const [activeBasemap, setActiveBasemap] = useState('esri')

  useEffect(() => {
    if (!mapRef.current || !baseTileRef.current) return
    const bm = BASEMAPS.find(b => b.id === activeBasemap)!
    baseTileRef.current.setUrl(bm.url)
    // hide label layer for OSM (it has labels built in)
    if (labelTileRef.current) {
      if (activeBasemap === 'osm') {
        mapRef.current.removeLayer(labelTileRef.current)
      } else {
        labelTileRef.current.addTo(mapRef.current)
      }
    }
  }, [activeBasemap])

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, { center: ALGERIA_CENTER, zoom: ALGERIA_ZOOM })
    const baseTile = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {maxZoom:19})
    const labelTile = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', {maxZoom:19, opacity:.7})
    baseTile.addTo(map)
    labelTile.addTo(map)
    baseTileRef.current  = baseTile
    labelTileRef.current = labelTile
    layerRefs.current = {
      cultures: L.featureGroup().addTo(map),
      elevage:  L.featureGroup().addTo(map),
      cereales: L.featureGroup().addTo(map),
      index: new Map(),
    }
    mapRef.current = map
    loadAndRender()
    return () => { map.remove(); mapRef.current = null }
  }, [])

  // ── focus on record (from clicking proprietaire name) ────────────────────────
  useEffect(() => {
    if (!focusData || !mapRef.current || !layerRefs.current) return
    const map = mapRef.current
    // wait for data to load then zoom
    const tryFocus = () => {
      const layer = layerRefs.current!.index.get(focusData.id)
      if (!layer) { setTimeout(tryFocus, 300); return }
      // Zoom to bounds or marker
      if ((layer as any).getBounds) {
        map.fitBounds((layer as any).getBounds(), { padding: [60,60], maxZoom:16 })
      } else if ((layer as any).getLatLng) {
        map.setView((layer as any).getLatLng(), 15)
      }
      // Open popup after zoom
      setTimeout(() => (layer as any).openPopup?.(), 600)
    }
    setTimeout(tryFocus, 400)
  }, [focusData])

  // ── layer visibility ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current||!layerRefs.current) return
    const map = mapRef.current
    const {cultures,elevage,cereales} = layerRefs.current
    const show = (l:L.FeatureGroup) => { if (!map.hasLayer(l)) map.addLayer(l) }
    const hide = (l:L.FeatureGroup) => { if (map.hasLayer(l)) map.removeLayer(l) }
    if (activeLayer==='all')       { show(cultures);show(elevage);show(cereales) }
    else if (activeLayer==='cultures') { show(cultures);hide(elevage);hide(cereales) }
    else if (activeLayer==='elevage')  { hide(cultures);show(elevage);hide(cereales) }
    else if (activeLayer==='cereales') { hide(cultures);hide(elevage);show(cereales) }
  }, [activeLayer])

  // ── draw mode ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current) return
    const map = mapRef.current
    if (!drawMode) { map.getContainer().style.cursor=''; return }

    if (drawMode==='elevage') {
      map.getContainer().style.cursor='crosshair'
      const onClick = (e:L.LeafletMouseEvent) => {
        setForm({...EMPTY_FORM, wilaya:profile?.wilaya||''})
        setModal({type:'elevage', latlng:e.latlng})
        onDrawModeChange(null)
        map.off('click',onClick)
        map.getContainer().style.cursor=''
      }
      map.on('click',onClick)
      return () => { map.off('click',onClick); map.getContainer().style.cursor='' }
    }

    if (drawMode==='cultures'||drawMode==='cereales') {
      const color = drawMode==='cultures'?'#f97316':'#ca8a04'
      import('leaflet-draw').then(()=>{
        const handler = new (L as any).Draw.Polygon(map,{
          shapeOptions:{color,fillColor:color,fillOpacity:.4},
          drawError:{color:'#e1e100',timeout:1000},
        })
        handler.enable()
        const onCreated = (e:any) => {
          const geometry = e.layer.toGeoJSON().geometry
          const area = calcAreaHa(geometry)
          map.removeLayer(e.layer)
          setForm({...EMPTY_FORM, wilaya:profile?.wilaya||'', superficie:area.toString()})
          setModal({type:drawMode, geometry})
          onDrawModeChange(null)
          map.off((L as any).Draw.Event.CREATED, onCreated)
        }
        map.on((L as any).Draw.Event.CREATED, onCreated)
        return ()=>{ handler.disable(); map.off((L as any).Draw.Event.CREATED, onCreated) }
      })
    }
  }, [drawMode])

  // ── save ──────────────────────────────────────────────────────────────────────
  const uploadPhoto = async (userId:string) => {
    if (!photoFile) return ''
    const ext = photoFile.name.split('.').pop()
    const path = `${userId}/${Date.now()}.${ext}`
    await supabase.storage.from('photos-proprietaires').upload(path,photoFile)
    return supabase.storage.from('photos-proprietaires').getPublicUrl(path).data.publicUrl
  }

  const handleSave = async () => {
    if (!form.nom||!form.proprietaire||!form.wilaya||!form.commune) {
      toast.error('Remplissez les champs obligatoires (*)'); return
    }
    setSaving(true)
    try {
      const {data:{user}} = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecté')
      const photoUrl = await uploadPhoto(user.id)

      if (modal?.type==='cultures') {
        const {error} = await supabase.from('cultures_maraicheres').insert({
          nom:form.nom, proprietaire:form.proprietaire, nationalite:form.nationalite,
          id_proprietaire:form.id_proprietaire, wilaya:form.wilaya, commune:form.commune,
          type:form.type, espece:form.espece, mode_calcul:form.mode_calcul,
          superficie:form.superficie?parseFloat(form.superficie):calcAreaHa(modal.geometry),
          nombre_arbres:form.nombre_arbres?parseInt(form.nombre_arbres):null,
          geometry:modal.geometry, production_3mois:parseFloat(form.production_3mois)||0,
          unite_production:form.unite_production, notes:form.notes,
          photo_proprietaire_url:photoUrl, user_id:user.id,
        })
        if (error) throw error
      } else if (modal?.type==='elevage') {
        const {error} = await supabase.from('elevage_new').insert({
          nom:form.nom, proprietaire:form.proprietaire, nationalite:form.nationalite,
          id_proprietaire:form.id_proprietaire, wilaya:form.wilaya, commune:form.commune,
          type_elevage:form.type_elevage, race:form.race,
          nombre_tetes:parseInt(form.nombre_tetes)||0,
          produit_principal:form.produit_principal,
          superficie_paturage:form.superficie_paturage?parseFloat(form.superficie_paturage):null,
          production_3mois:parseFloat(form.production_3mois)||0,
          unite_production:form.unite_production,
          latitude:modal.latlng?.lat, longitude:modal.latlng?.lng,
          notes:form.notes, photo_proprietaire_url:photoUrl, user_id:user.id,
        })
        if (error) throw error
      } else if (modal?.type==='cereales') {
        const {error} = await supabase.from('cereales').insert({
          nom:form.nom, proprietaire:form.proprietaire, nationalite:form.nationalite,
          id_proprietaire:form.id_proprietaire, wilaya:form.wilaya, commune:form.commune,
          espece:form.espece, variete:form.variete,
          superficie:parseFloat(form.superficie)||calcAreaHa(modal.geometry),
          geometry:modal.geometry, production_3mois:parseFloat(form.production_3mois)||0,
          unite_production:form.unite_production, notes:form.notes,
          photo_proprietaire_url:photoUrl, user_id:user.id,
        })
        if (error) throw error
      }

      toast.success('✅ Enregistré avec succès !')
      setModal(null); setPhotoFile(null); setPhotoPreview('')
      await loadAndRender()
    } catch(err:any) {
      toast.error('❌ '+err.message)
    } finally { setSaving(false) }
  }

  const INPUT = "w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-yellow-400"
  const LABEL = "block text-xs font-semibold text-gray-600 mb-1"

  return (
    <div className="relative w-full h-full">
      <div ref={containerRef} className="w-full h-full" />

      {/* Basemap switcher — bottom left */}
      <div className="absolute bottom-6 left-4 z-[1000] flex gap-1 p-1 rounded-xl shadow-lg"
        style={{background:'rgba(13,43,26,0.85)', backdropFilter:'blur(6px)'}}>
        {BASEMAPS.map(bm => (
          <button key={bm.id} onClick={() => setActiveBasemap(bm.id)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold transition-all"
            style={{
              background: activeBasemap === bm.id ? '#c9a84c' : 'transparent',
              color: activeBasemap === bm.id ? '#0d2b1a' : '#c9a84c',
            }}>
            {bm.label}
          </button>
        ))}
      </div>

      {modal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{background:'rgba(0,0,0,.6)'}}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b" style={{borderColor:'rgba(201,168,76,.2)'}}>
              <h2 className="text-base font-bold" style={{color:'#0d2b1a'}}>
                {modal.type==='cultures'?'🥕 Légumes & Fruits':modal.type==='elevage'?'🐾 Élevage':'🌾 Céréales'}
                {form.superficie && modal.type!=='elevage' && (
                  <span className="ml-3 text-sm font-normal text-blue-600">📐 {form.superficie} ha (calculé)</span>
                )}
              </h2>
              <button onClick={()=>setModal(null)}><X size={20} className="text-gray-400 hover:text-gray-600"/></button>
            </div>

            <div className="p-6 space-y-4">
              {/* Photo upload */}
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden bg-gray-50">
                  {photoPreview
                    ? <img src={photoPreview} className="w-full h-full object-cover rounded-xl"/>
                    : <Camera size={20} className="text-gray-400"/>}
                </div>
                <label className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer border border-yellow-200" style={{background:'rgba(201,168,76,.08)',color:'#0d2b1a'}}>
                  <Upload size={12}/> Photo propriétaire
                  <input type="file" accept="image/*" className="hidden"
                    onChange={e=>{const f=e.target.files?.[0];if(f){setPhotoFile(f);setPhotoPreview(URL.createObjectURL(f))}}}/>
                </label>
              </div>

              {/* Common: Nom + Propriétaire */}
              <div className="grid grid-cols-2 gap-3">
                <div><label className={LABEL}>Nom *</label><input className={INPUT} value={form.nom} onChange={e=>f('nom',e.target.value)}/></div>
                <div><label className={LABEL}>Propriétaire *</label><input className={INPUT} value={form.proprietaire} onChange={e=>f('proprietaire',e.target.value)}/></div>
              </div>

              {/* N° ID + Nationalité */}
              <div className="grid grid-cols-2 gap-3">
                <div><label className={LABEL}>N° ID</label><input className={INPUT} value={form.id_proprietaire} onChange={e=>f('id_proprietaire',e.target.value)}/></div>
                <div><label className={LABEL}>Nationalité</label>
                  <select className={INPUT} value={form.nationalite} onChange={e=>f('nationalite',e.target.value)}>
                    {NATIONALITES.map(n=><option key={n}>{n}</option>)}
                  </select>
                </div>
              </div>

              {/* Wilaya + Commune */}
              <div className="grid grid-cols-2 gap-3">
                <div><label className={LABEL}>Wilaya *</label>
                  <select className={INPUT} value={form.wilaya} onChange={e=>f('wilaya',e.target.value)}>
                    <option value="">Sélectionner...</option>
                    {WILAYAS.map(w=><option key={w.code} value={w.nom}>{w.code} — {w.nom}</option>)}
                  </select>
                </div>
                <div><label className={LABEL}>Commune *</label>
                  <select className={INPUT} value={form.commune} onChange={e=>f('commune',e.target.value)}>
                    <option value="">Sélectionner...</option>
                    {communes.map(c=><option key={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              {/* ── CULTURES ── */}
              {modal.type==='cultures' && <>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LABEL}>Type</label>
                    <select className={INPUT} value={form.type} onChange={e=>f('type',e.target.value)}>
                      <option>Légume</option><option>Fruit</option>
                    </select>
                  </div>
                  <div><label className={LABEL}>Espèce *</label>
                    <select className={INPUT} value={form.espece} onChange={e=>f('espece',e.target.value)}>
                      <option value="">Sélectionner...</option>
                      {(form.type==='Légume'?ESP_LEG:ESP_FRU).map(e=><option key={e}>{e}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  {['superficie','nombre_arbres'].map(m=>(
                    <button key={m} type="button" onClick={()=>f('mode_calcul',m)}
                      className="flex-1 py-2 rounded-xl text-xs font-semibold border-2 transition-all"
                      style={{borderColor:form.mode_calcul===m?'#c9a84c':'#e5e7eb',background:form.mode_calcul===m?'rgba(201,168,76,.1)':'white'}}>
                      {m==='superficie'?'📐 Superficie (ha)':'🌳 Nombre arbres'}
                    </button>
                  ))}
                </div>
                {form.mode_calcul==='superficie'
                  ? <div><label className={LABEL}>Superficie (ha) <span className="text-blue-500 font-normal">— calculée automatiquement depuis le polygone</span></label>
                      <input type="number" className={INPUT} value={form.superficie} onChange={e=>f('superficie',e.target.value)}/></div>
                  : <div><label className={LABEL}>Nombre d'arbres</label>
                      <input type="number" className={INPUT} value={form.nombre_arbres} onChange={e=>f('nombre_arbres',e.target.value)}/></div>
                }
              </>}

              {/* ── ELEVAGE ── */}
              {modal.type==='elevage' && <>
                <div><label className={LABEL}>Type d'élevage *</label>
                  <div className="grid grid-cols-3 gap-2 mt-1">
                    {TYPES_EL.map(t=>(
                      <button key={t.v} type="button"
                        onClick={()=>setForm((p:any)=>({...p,type_elevage:t.v,race:'',produit_principal:''}))}
                        className="py-2 rounded-xl text-xs font-semibold border-2 transition-all"
                        style={{borderColor:form.type_elevage===t.v?'#c9a84c':'#e5e7eb',background:form.type_elevage===t.v?'rgba(201,168,76,.1)':'white'}}>
                        {t.l}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LABEL}>Race</label>
                    <select className={INPUT} value={form.race} onChange={e=>f('race',e.target.value)}>
                      <option value="">Sélectionner...</option>
                      {(RACES[form.type_elevage]||[]).map(r=><option key={r}>{r}</option>)}
                    </select>
                  </div>
                  <div><label className={LABEL}>Nombre de têtes *</label>
                    <input type="number" className={INPUT} value={form.nombre_tetes} onChange={e=>f('nombre_tetes',e.target.value)}/>
                  </div>
                </div>
                <div><label className={LABEL}>Produit principal</label>
                  <select className={INPUT} value={form.produit_principal} onChange={e=>f('produit_principal',e.target.value)}>
                    <option value="">Sélectionner...</option>
                    {(TYPES_EL.find(t=>t.v===form.type_elevage)?.p||[]).map(p=><option key={p}>{p}</option>)}
                  </select>
                </div>
                <div><label className={LABEL}>Superficie pâturage (ha)</label>
                  <input type="number" className={INPUT} value={form.superficie_paturage} onChange={e=>f('superficie_paturage',e.target.value)}/>
                </div>
              </>}

              {/* ── CEREALES ── */}
              {modal.type==='cereales' && <>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className={LABEL}>Espèce *</label>
                    <select className={INPUT} value={form.espece} onChange={e=>f('espece',e.target.value)}>
                      <option value="">Sélectionner...</option>
                      {ESP_CER.map(e=><option key={e}>{e}</option>)}
                    </select>
                  </div>
                  <div><label className={LABEL}>Variété</label>
                    <input className={INPUT} value={form.variete} onChange={e=>f('variete',e.target.value)}/>
                  </div>
                </div>
                <div><label className={LABEL}>Superficie (ha) <span className="text-blue-500 font-normal">— calculée automatiquement</span></label>
                  <input type="number" className={INPUT} value={form.superficie} onChange={e=>f('superficie',e.target.value)}/>
                </div>
              </>}

              {/* Production (common) */}
              <div className="grid grid-cols-2 gap-3">
                <div><label className={LABEL}>Production / 3 mois</label>
                  <input type="number" className={INPUT} value={form.production_3mois} onChange={e=>f('production_3mois',e.target.value)}/>
                </div>
                <div><label className={LABEL}>Unité</label>
                  <select className={INPUT} value={form.unite_production} onChange={e=>f('unite_production',e.target.value)}>
                    {['Tonne','Quintal','Kg','Litre','Unité','Autre'].map(u=><option key={u}>{u}</option>)}
                  </select>
                </div>
              </div>

              <div><label className={LABEL}>Notes</label>
                <textarea className={INPUT} rows={2} value={form.notes} onChange={e=>f('notes',e.target.value)}/>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t flex justify-end gap-3" style={{borderColor:'rgba(201,168,76,.2)'}}>
              <button onClick={()=>setModal(null)} className="px-5 py-2.5 rounded-xl text-sm font-medium border border-gray-200 text-gray-600 hover:bg-gray-50">
                Annuler
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2.5 rounded-xl text-sm font-bold transition-all hover:scale-105"
                style={{background:'#c9a84c',color:'#0d2b1a',opacity:saving?.7:1}}>
                {saving?'Enregistrement...':'✅ Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
