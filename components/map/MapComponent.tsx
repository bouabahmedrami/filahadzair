// components/map/MapComponent.tsx
'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet-draw/dist/leaflet.draw.css'
import { getParcelles } from '@/lib/api/parcelles'
import { getRuchers } from '@/lib/api/ruchers'
import { getElevages } from '@/lib/api/elevage'
import type { MapLayer, Parcelle, Rucher, Elevage } from '@/types'
import { ALGERIA_CENTER, ALGERIA_ZOOM } from '@/lib/algeria'
import ParcelleFormModal from '@/components/forms/ParcelleFormModal'
import RucherFormModal from '@/components/forms/RucherFormModal'
import ElevageFormModal from '@/components/forms/ElevageFormModal'

// Fix Leaflet default markers
delete (L.Icon.Default.prototype as any)._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

interface Props {
  activeLayer: MapLayer
  drawMode: 'parcelle' | 'rucher' | 'elevage' | null
  onDrawModeChange: (mode: null) => void
}

// Custom icons
const createIcon = (color: string, emoji: string) =>
  L.divIcon({
    html: `<div style="background:${color};width:32px;height:32px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;font-size:16px">${emoji}</div>`,
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  })

const RUCHER_ICON = createIcon('#eab308', '🐝')
const ELEVAGE_ICON = createIcon('#b45309', '🐄')

export default function MapComponent({ activeLayer, drawMode, onDrawModeChange }: Props) {
  const mapRef = useRef<L.Map | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const layersRef = useRef<{
    parcelles: L.FeatureGroup
    ruchers: L.FeatureGroup
    elevage: L.FeatureGroup
    draw: L.FeatureGroup
  } | null>(null)

  const [parcelles, setParcelles] = useState<Parcelle[]>([])
  const [ruchers, setRuchers] = useState<Rucher[]>([])
  const [elevages, setElevages] = useState<Elevage[]>([])

  // Form modals
  const [parcelleModal, setParcelleModal] = useState<{ open: boolean; geometry?: any }>({ open: false })
  const [rucherModal, setRucherModal] = useState<{ open: boolean; latlng?: L.LatLng }>({ open: false })
  const [elevageModal, setElevageModal] = useState<{ open: boolean; latlng?: L.LatLng }>({ open: false })

  // Load data
  const loadData = useCallback(async () => {
    const [p, r, e] = await Promise.all([getParcelles(), getRuchers(), getElevages()])
    setParcelles(p)
    setRuchers(r)
    setElevages(e)
  }, [])

  useEffect(() => { loadData() }, [loadData])

  // Initialize map
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: ALGERIA_CENTER,
      zoom: ALGERIA_ZOOM,
      zoomControl: true,
    })

    // Satellite tile layer (ESRI World Imagery)
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Tiles © Esri — Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP',
        maxZoom: 19,
      }
    ).addTo(map)

    // Labels overlay
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { maxZoom: 19, opacity: 0.7 }
    ).addTo(map)

    // Feature groups
    const parcellesGroup = L.featureGroup().addTo(map)
    const ruchersGroup = L.featureGroup().addTo(map)
    const elevageGroup = L.featureGroup().addTo(map)
    const drawGroup = L.featureGroup().addTo(map)

    layersRef.current = {
      parcelles: parcellesGroup,
      ruchers: ruchersGroup,
      elevage: elevageGroup,
      draw: drawGroup,
    }

    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Render parcelles
  useEffect(() => {
    if (!layersRef.current) return
    const group = layersRef.current.parcelles
    group.clearLayers()

    parcelles.forEach(p => {
      if (!p.geometry) return
      const layer = L.geoJSON(p.geometry as any, {
        style: {
          color: '#166534',
          fillColor: '#22c55e',
          fillOpacity: 0.4,
          weight: 2,
        }
      })
      layer.bindPopup(`
        <div style="min-width:200px;font-family:Tajawal,sans-serif">
          <h3 style="font-weight:700;color:#166534;margin-bottom:4px">🌾 ${p.nom}</h3>
          <p style="color:#6b7280;font-size:12px;margin:2px 0">👤 ${p.proprietaire}</p>
          ${p.culture_principale ? `<p style="color:#6b7280;font-size:12px;margin:2px 0">🌱 ${p.culture_principale}</p>` : ''}
          <p style="color:#6b7280;font-size:12px;margin:2px 0">📐 ${p.superficie?.toFixed(2)} ha</p>
          <p style="color:#6b7280;font-size:12px;margin:2px 0">📍 ${p.commune}, ${p.wilaya}</p>
        </div>
      `)
      group.addLayer(layer)
    })
  }, [parcelles])

  // Render ruchers
  useEffect(() => {
    if (!layersRef.current) return
    const group = layersRef.current.ruchers
    group.clearLayers()

    ruchers.forEach(r => {
      const marker = L.marker([r.latitude, r.longitude], { icon: RUCHER_ICON })
      marker.bindPopup(`
        <div style="min-width:180px;font-family:Tajawal,sans-serif">
          <h3 style="font-weight:700;color:#854d0e;margin-bottom:4px">🐝 ${r.nom}</h3>
          <p style="color:#6b7280;font-size:12px;margin:2px 0">👤 ${r.proprietaire}</p>
          <p style="color:#6b7280;font-size:12px;margin:2px 0">🍯 ${r.nombre_ruches} ruches</p>
          ${r.type_miel ? `<p style="color:#6b7280;font-size:12px;margin:2px 0">🌸 ${r.type_miel}</p>` : ''}
          <p style="color:#6b7280;font-size:12px;margin:2px 0">📍 ${r.commune}, ${r.wilaya}</p>
        </div>
      `)
      group.addLayer(marker)
    })
  }, [ruchers])

  // Render elevage
  useEffect(() => {
    if (!layersRef.current) return
    const group = layersRef.current.elevage
    group.clearLayers()

    elevages.forEach(e => {
      const marker = L.marker([e.latitude, e.longitude], { icon: ELEVAGE_ICON })
      marker.bindPopup(`
        <div style="min-width:180px;font-family:Tajawal,sans-serif">
          <h3 style="font-weight:700;color:#7c2d12;margin-bottom:4px">🐄 ${e.nom}</h3>
          <p style="color:#6b7280;font-size:12px;margin:2px 0">👤 ${e.proprietaire}</p>
          <p style="color:#6b7280;font-size:12px;margin:2px 0">🐮 ${e.nombre_tetes} têtes · ${e.type}</p>
          ${e.race ? `<p style="color:#6b7280;font-size:12px;margin:2px 0">🧬 ${e.race}</p>` : ''}
          <p style="color:#6b7280;font-size:12px;margin:2px 0">📍 ${e.commune}, ${e.wilaya}</p>
        </div>
      `)
      group.addLayer(marker)
    })
  }, [elevages])

  // Handle layer visibility
  useEffect(() => {
    if (!mapRef.current || !layersRef.current) return
    const { parcelles: pg, ruchers: rg, elevage: eg } = layersRef.current
    const map = mapRef.current

    if (activeLayer === 'all') {
      if (!map.hasLayer(pg)) map.addLayer(pg)
      if (!map.hasLayer(rg)) map.addLayer(rg)
      if (!map.hasLayer(eg)) map.addLayer(eg)
    } else {
      if (activeLayer === 'parcelles') { map.addLayer(pg); map.removeLayer(rg); map.removeLayer(eg) }
      if (activeLayer === 'ruchers') { map.removeLayer(pg); map.addLayer(rg); map.removeLayer(eg) }
      if (activeLayer === 'elevage') { map.removeLayer(pg); map.removeLayer(rg); map.addLayer(eg) }
    }
  }, [activeLayer])

  // Handle draw mode
  useEffect(() => {
    if (!mapRef.current || !layersRef.current) return
    const map = mapRef.current

    if (!drawMode) return

    if (drawMode === 'rucher' || drawMode === 'elevage') {
      const onClick = (e: L.LeafletMouseEvent) => {
        if (drawMode === 'rucher') setRucherModal({ open: true, latlng: e.latlng })
        if (drawMode === 'elevage') setElevageModal({ open: true, latlng: e.latlng })
        onDrawModeChange(null)
        map.off('click', onClick)
        map.getContainer().style.cursor = ''
      }
      map.getContainer().style.cursor = 'crosshair'
      map.on('click', onClick)
      return () => {
        map.off('click', onClick)
        map.getContainer().style.cursor = ''
      }
    }

    if (drawMode === 'parcelle') {
      // Use leaflet-draw for polygon drawing
      import('leaflet-draw').then(() => {
        const drawHandler = new (L as any).Draw.Polygon(map, {
          shapeOptions: { color: '#166534', fillColor: '#22c55e', fillOpacity: 0.4 }
        })
        drawHandler.enable()

        const onCreated = (e: any) => {
          setParcelleModal({ open: true, geometry: e.layer.toGeoJSON().geometry })
          layersRef.current!.draw.addLayer(e.layer)
          onDrawModeChange(null)
          map.off(L.Draw.Event.CREATED, onCreated)
        }
        map.on(L.Draw.Event.CREATED, onCreated)

        return () => {
          drawHandler.disable()
          map.off(L.Draw.Event.CREATED, onCreated)
        }
      })
    }
  }, [drawMode])

  const handleParcelleSuccess = () => {
    setParcelleModal({ open: false })
    layersRef.current?.draw.clearLayers()
    loadData()
  }

  return (
    <>
      <div ref={containerRef} className="w-full h-full" />

      {parcelleModal.open && (
        <ParcelleFormModal
          geometry={parcelleModal.geometry}
          onSuccess={handleParcelleSuccess}
          onClose={() => { setParcelleModal({ open: false }); layersRef.current?.draw.clearLayers() }}
        />
      )}
      {rucherModal.open && rucherModal.latlng && (
        <RucherFormModal
          latlng={rucherModal.latlng}
          onSuccess={() => { setRucherModal({ open: false }); loadData() }}
          onClose={() => setRucherModal({ open: false })}
        />
      )}
      {elevageModal.open && elevageModal.latlng && (
        <ElevageFormModal
          latlng={elevageModal.latlng}
          onSuccess={() => { setElevageModal({ open: false }); loadData() }}
          onClose={() => setElevageModal({ open: false })}
        />
      )}
    </>
  )
}
