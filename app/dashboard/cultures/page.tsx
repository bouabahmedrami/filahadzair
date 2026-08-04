'use client'

import { useState, useEffect } from 'react'
import { Camera, Eye, Carrot, Search, Edit2, Trash2, Map, TrendingUp } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/hooks/useAuth'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import ProductionModal from '@/components/production/ProductionModal'
import PhotosModal from '@/components/photos/PhotosModal'
import DetailModal from '@/components/produits/DetailModal'

function calculateAreaHa(geometry: any): string {
  if (!geometry || geometry.type !== 'Polygon') return '—'
  const coords = geometry.coordinates[0]
  let area = 0
  for (let i = 0; i < coords.length - 1; i++) {
    const [x1, y1] = coords[i]; const [x2, y2] = coords[i + 1]
    area += (x2 - x1) * (y2 + y1)
  }
  const areaM2 = Math.abs(area / 2) * 111319.9 * 111319.9 * Math.cos((coords[0][1] * Math.PI) / 180)
  return (areaM2 / 10000).toFixed(2)
}

export default function CulturesPage() {
  const { profile } = useAuth()
  const supabase = createClient()
  const router = useRouter()
  const [records, setRecords] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [productionRecord, setProductionRecord] = useState<any>(null)
  const [photosRecord, setPhotosRecord] = useState<any>(null)
  const [detailRecord, setDetailRecord] = useState<any>(null)

  const loadData = async () => {
    setLoading(true)
    const { data } = await supabase.from('cultures_maraicheres').select('*').order('created_at', { ascending: false })
    setRecords(data || [])
    setLoading(false)
  }

  useEffect(() => { loadData() }, [])

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cet enregistrement ?')) return
    await supabase.from('cultures_maraicheres').delete().eq('id', id)
    toast.success('🗑️ Supprimé')
    loadData()
  }

  const goToMap = (r: any) => {
    if (r.geometry) { sessionStorage.setItem('mapFocusId', r.id); sessionStorage.setItem('mapFocusType', 'cultures') }
    router.push('/dashboard/map')
  }
  const goToMapDraw = () => { sessionStorage.setItem('mapDrawMode', 'cultures'); router.push('/dashboard/map') }
  const goToMapEdit = (r: any) => {
    sessionStorage.setItem('mapEditId', r.id); sessionStorage.setItem('mapEditType', 'cultures'); sessionStorage.setItem('mapEditData', JSON.stringify(r))
    router.push('/dashboard/map')
  }

  const filtered = records.filter(r =>
    r.nom?.toLowerCase().includes(search.toLowerCase()) ||
    r.proprietaire?.toLowerCase().includes(search.toLowerCase()) ||
    r.espece?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2"><Carrot className="text-orange-500" size={28}/> Légumes & Fruits</h1>
          <p className="text-sm text-gray-500 mt-1">Wilaya : {profile?.wilaya || '—'} — {records.length} enregistrement(s)</p>
        </div>
        <button onClick={goToMapDraw} className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow hover:scale-105 transition-all" style={{background:'#c9a84c',color:'#0d2b1a'}}>
          <Map size={16}/> + Ajouter sur la carte
        </button>
      </div>

      <div className="relative mb-6">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Rechercher..."
          className="pl-9 pr-4 py-2.5 w-full max-w-md rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead style={{background:'#0d2b1a'}}>
            <tr>
              {['Nom','Propriétaire','Type','Espèce','Superficie/Arbres','Production/3mois','Wilaya','Commune','Ajouté par','Modifié par','Actions'].map(h=>(
                <th key={h} className="px-4 py-3 text-left text-xs font-semibold whitespace-nowrap" style={{color:'#c9a84c'}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? <tr><td colSpan={11} className="text-center py-8 text-gray-400">Chargement...</td></tr>
            : filtered.length===0 ? <tr><td colSpan={11} className="text-center py-14 text-gray-400">
                <Map size={44} className="mx-auto mb-3 opacity-20"/>
                <p className="font-medium">Aucun enregistrement</p>
                <p className="text-xs mt-1">Cliquez sur <b>"+ Ajouter sur la carte"</b></p>
              </td></tr>
            : filtered.map((r,i)=>(
              <tr key={r.id} className={`${i%2===0?'bg-white':'bg-gray-50'} hover:bg-yellow-50 transition-colors`}>
                <td className="px-4 py-3"><button onClick={()=>goToMap(r)} className="font-semibold hover:underline text-left" style={{color:'#0d2b1a'}}>{r.nom}</button></td>
                <td className="px-4 py-3">
                  <button onClick={()=>goToMap(r)} className="flex items-center gap-2 hover:opacity-80 text-left">
                    {r.photo_proprietaire_url
                      ? <img src={r.photo_proprietaire_url} className="w-8 h-8 rounded-full object-cover border-2 border-yellow-200"/>
                      : <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold" style={{background:'#c9a84c'}}>{r.proprietaire?.[0]?.toUpperCase()}</div>}
                    <div>
                      <div className="font-medium hover:underline" style={{color:'#0d2b1a'}}>{r.proprietaire}</div>
                      {r.id_proprietaire&&<div className="text-xs text-gray-400">ID: {r.id_proprietaire}</div>}
                      <div className="text-xs text-gray-400">{r.nationalite}</div>
                    </div>
                  </button>
                </td>
                <td className="px-4 py-3"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${r.type==='Légume'?'bg-green-100 text-green-700':'bg-orange-100 text-orange-700'}`}>{r.type}</span></td>
                <td className="px-4 py-3 font-medium">{r.espece}</td>
                <td className="px-4 py-3 font-medium">
                  {r.mode_calcul==='superficie'?<span className="text-blue-700">{r.superficie||calculateAreaHa(r.geometry)} ha</span>:<span className="text-green-700">{r.nombre_arbres} arbres</span>}
                </td>
                <td className="px-4 py-3">
                  <button onClick={()=>setProductionRecord(r)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border-2 hover:scale-105 transition-all" style={{borderColor:'#f97316',color:'#f97316',background:'#fff7ed'}}>
                    <TrendingUp size={12}/> {r.production_3mois} {r.unite_production}
                  </button>
                </td>
                <td className="px-4 py-3 text-gray-600">{r.wilaya}</td>
                <td className="px-4 py-3 text-gray-600">{r.commune}</td>
                <td className="px-4 py-3"><div className="text-xs font-medium text-gray-800">{r.created_by}</div><div className="text-xs text-gray-400">{r.created_at?new Date(r.created_at).toLocaleString('fr-DZ'):'—'}</div></td>
                <td className="px-4 py-3"><div className="text-xs font-medium text-gray-800">{r.updated_by}</div><div className="text-xs text-gray-400">{r.updated_at?new Date(r.updated_at).toLocaleString('fr-DZ'):'—'}</div></td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={()=>setDetailRecord(r)} className="p-1.5 rounded-lg hover:bg-blue-50 text-blue-500" title="Détail produits"><Eye size={15}/></button>
                    <button onClick={()=>setPhotosRecord(r)} className="p-1.5 rounded-lg hover:bg-orange-50" title="Photos" style={{color:'#f97316'}}>  <Camera size={15}/></button>
                    <button onClick={()=>goToMapEdit(r)} className="p-1.5 rounded-lg hover:bg-yellow-50" style={{color:'#c9a84c'}}><Edit2 size={15}/></button>
                    <button onClick={()=>handleDelete(r.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-red-500"><Trash2 size={15}/></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {detailRecord&&<DetailModal record={detailRecord} recordType="cultures" onClose={()=>setDetailRecord(null)} onOpenPhotos={()=>{setPhotosRecord(detailRecord);setDetailRecord(null)}}/> }
      {photosRecord&&<PhotosModal record={photosRecord} recordType="cultures" onClose={()=>setPhotosRecord(null)}/>}
      {productionRecord && (
        <ProductionModal record={productionRecord} recordType="cultures"
          onClose={()=>setProductionRecord(null)} onSaved={loadData}/>
      )}
    </div>
  )
}
