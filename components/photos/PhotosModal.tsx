'use client'

import { useState, useEffect, useRef } from 'react'
import { X, Camera, Trash2, Upload, ZoomIn, ChevronLeft, ChevronRight, Loader2, ImageOff } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'

interface Props {
  record: any
  recordType: 'cultures' | 'elevage' | 'cereales'
  onClose: () => void
}

const TYPE_COLOR: Record<string, string> = {
  cultures: '#f97316',
  elevage:  '#b45309',
  cereales: '#a16207',
}

export default function PhotosModal({ record, recordType, onClose }: Props) {
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [photos, setPhotos] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [lightbox, setLightbox] = useState<number | null>(null)
  const [caption, setCaption] = useState('')
  const color = TYPE_COLOR[recordType]

  const loadPhotos = async () => {
    setLoading(true)
    const { data } = await supabase
      .from('record_photos')
      .select('*')
      .eq('record_id', record.id)
      .eq('record_type', recordType)
      .order('created_at', { ascending: false })
    setPhotos(data || [])
    setLoading(false)
  }

  useEffect(() => { loadPhotos() }, [])

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    if (files.some(f => f.size > 10 * 1024 * 1024)) { toast.error('Max 10MB par photo'); return }
    setUploading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecté')
      const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).single()

      for (const file of files) {
        const ext = file.name.split('.').pop()
        const path = `records/${recordType}/${record.id}/${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
        const { error: upErr } = await supabase.storage.from('photos-proprietaires').upload(path, file)
        if (upErr) throw upErr
        const { data: { publicUrl } } = supabase.storage.from('photos-proprietaires').getPublicUrl(path)
        await supabase.from('record_photos').insert({
          record_id: record.id,
          record_type: recordType,
          record_nom: record.nom,
          url: publicUrl,
          caption: caption || null,
          uploaded_by: profile?.full_name || user.email,
          uploaded_by_id: user.id,
        })
      }
      toast.success(`✅ ${files.length} photo(s) ajoutée(s) !`)
      setCaption('')
      loadPhotos()
    } catch (err: any) {
      toast.error('❌ ' + err.message)
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const deletePhoto = async (photo: any) => {
    if (!confirm('Supprimer cette photo ?')) return
    try {
      // Extract path from URL
      const urlParts = photo.url.split('/photos-proprietaires/')
      if (urlParts[1]) {
        await supabase.storage.from('photos-proprietaires').remove([urlParts[1]])
      }
      await supabase.from('record_photos').delete().eq('id', photo.id)
      toast.success('🗑️ Photo supprimée')
      loadPhotos()
      if (lightbox !== null) setLightbox(null)
    } catch (err: any) {
      toast.error('❌ ' + err.message)
    }
  }

  const prevPhoto = () => setLightbox(l => l !== null ? (l - 1 + photos.length) % photos.length : null)
  const nextPhoto = () => setLightbox(l => l !== null ? (l + 1) % photos.length : null)

  return (
    <>
      {/* Main modal */}
      <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4" style={{background:'rgba(0,0,0,0.6)'}}>
        <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">

          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b" style={{borderColor:'rgba(201,168,76,.2)'}}>
            <div>
              <h2 className="font-bold text-gray-900 flex items-center gap-2">
                <Camera size={18} style={{color}}/> Photos — {record.nom}
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">{record.proprietaire} · {record.commune}, {record.wilaya}</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-1 rounded-full font-semibold" style={{background:color+'15', color}}>
                {photos.length} photo(s)
              </span>
              <button onClick={onClose}><X size={20} className="text-gray-400 hover:text-gray-600"/></button>
            </div>
          </div>

          {/* Upload area */}
          <div className="px-6 pt-4 pb-3 border-b border-gray-100">
            <div className="flex gap-3">
              <input
                value={caption}
                onChange={e => setCaption(e.target.value)}
                placeholder="Légende (optionnel)..."
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"
              />
              <button
                onClick={() => inputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
                style={{background:'#c9a84c', color:'#0d2b1a'}}>
                {uploading
                  ? <><Loader2 size={14} className="animate-spin"/> Upload...</>
                  : <><Upload size={14}/> Ajouter photos</>
                }
              </button>
              <input
                ref={inputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleUpload}
              />
            </div>
            <p className="text-xs text-gray-400 mt-1.5">Formats: JPG, PNG, WEBP — Max 10MB par photo — Sélection multiple possible</p>
          </div>

          {/* Photos grid */}
          <div className="flex-1 overflow-y-auto p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="w-8 h-8 border-4 border-yellow-400 border-t-transparent rounded-full animate-spin mx-auto mb-2"/>
                <p className="text-sm text-gray-400">Chargement...</p>
              </div>
            ) : photos.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{background:color+'15'}}>
                  <ImageOff size={28} style={{color}} className="opacity-50"/>
                </div>
                <p className="font-semibold text-gray-500">Aucune photo</p>
                <p className="text-sm text-gray-400 mt-1">Cliquez sur "Ajouter photos" pour commencer</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {photos.map((photo, idx) => (
                  <div key={photo.id} className="group relative rounded-2xl overflow-hidden bg-gray-100 aspect-square cursor-pointer shadow-sm hover:shadow-md transition-all">
                    <img
                      src={photo.url}
                      alt={photo.caption || `Photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onClick={() => setLightbox(idx)}
                    />
                    {/* Overlay */}
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                      <button onClick={() => setLightbox(idx)}
                        className="w-9 h-9 rounded-full bg-white/90 flex items-center justify-center hover:scale-110 transition-all">
                        <ZoomIn size={16} className="text-gray-700"/>
                      </button>
                      <button onClick={() => deletePhoto(photo)}
                        className="w-9 h-9 rounded-full bg-red-500/90 flex items-center justify-center hover:scale-110 transition-all">
                        <Trash2 size={14} className="text-white"/>
                      </button>
                    </div>
                    {/* Caption */}
                    {photo.caption && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/70 to-transparent px-2 py-1.5">
                        <p className="text-xs text-white truncate">{photo.caption}</p>
                      </div>
                    )}
                    {/* Badge number */}
                    <div className="absolute top-2 left-2 w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white"
                      style={{background: color}}>
                      {idx + 1}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer info */}
          {photos.length > 0 && (
            <div className="px-6 py-3 border-t border-gray-100 text-xs text-gray-400 flex items-center gap-4">
              <span>📸 {photos.length} photo(s)</span>
              <span>👤 Ajouté par: {photos[0]?.uploaded_by}</span>
              <span>📅 Dernière: {new Date(photos[0]?.created_at).toLocaleDateString('fr-DZ')}</span>
            </div>
          )}
        </div>
      </div>

      {/* Lightbox */}
      {lightbox !== null && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center" style={{background:'rgba(0,0,0,0.95)'}}>
          {/* Close */}
          <button onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 z-10">
            <X size={20}/>
          </button>

          {/* Counter */}
          <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-white/10 text-white text-sm font-semibold">
            {lightbox + 1} / {photos.length}
          </div>

          {/* Delete button */}
          <button onClick={() => deletePhoto(photos[lightbox])}
            className="absolute top-4 left-4 w-10 h-10 rounded-full bg-red-500/80 flex items-center justify-center text-white hover:bg-red-500 z-10">
            <Trash2 size={16}/>
          </button>

          {/* Prev */}
          {photos.length > 1 && (
            <button onClick={prevPhoto}
              className="absolute left-4 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all">
              <ChevronLeft size={24}/>
            </button>
          )}

          {/* Image */}
          <div className="max-w-4xl max-h-[85vh] px-16 flex flex-col items-center gap-3">
            <img
              src={photos[lightbox]?.url}
              alt={photos[lightbox]?.caption || ''}
              className="max-w-full max-h-[75vh] object-contain rounded-xl shadow-2xl"
            />
            {photos[lightbox]?.caption && (
              <p className="text-white/80 text-sm text-center px-4">{photos[lightbox].caption}</p>
            )}
            <div className="flex items-center gap-4 text-white/50 text-xs">
              <span>👤 {photos[lightbox]?.uploaded_by}</span>
              <span>📅 {new Date(photos[lightbox]?.created_at).toLocaleString('fr-DZ')}</span>
            </div>
          </div>

          {/* Next */}
          {photos.length > 1 && (
            <button onClick={nextPhoto}
              className="absolute right-4 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all">
              <ChevronRight size={24}/>
            </button>
          )}

          {/* Thumbnail strip */}
          {photos.length > 1 && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 px-4 py-2 rounded-2xl bg-black/40">
              {photos.map((p, i) => (
                <button key={p.id} onClick={() => setLightbox(i)}
                  className="flex-shrink-0 transition-all"
                  style={{opacity: i === lightbox ? 1 : 0.4, transform: i === lightbox ? 'scale(1.15)' : 'scale(1)'}}>
                  <img src={p.url} className="w-10 h-10 rounded-lg object-cover border-2"
                    style={{borderColor: i === lightbox ? color : 'transparent'}}/>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
