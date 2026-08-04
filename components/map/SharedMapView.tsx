// components/map/SharedMapView.tsx
// Read-only Leaflet map for the public shared view
'use client'

import { useEffect, useRef } from 'react'
import type { Parcelle, Rucher, Elevage } from '@/types'

interface Props {
  parcelles: Parcelle[]
  ruchers:   Rucher[]
  elevage:   Elevage[]
}

const TYPE_COLORS: Record<string, string> = {
  culture:  '#16a34a',
  verger:   '#d97706',
  paturage: '#0891b2',
  'jachère': '#94a3b8',
}

export default function SharedMapView({ parcelles, ruchers, elevage }: Props) {
  const mapRef    = useRef<any>(null)
  const divRef    = useRef<HTMLDivElement>(null)
  const layersRef = useRef<any[]>([])

  useEffect(() => {
    if (!divRef.current || mapRef.current) return

    const L = require('leaflet')
    require('leaflet/dist/leaflet.css')

    // Center on Algeria
    const ALGERIA_CENTER: [number, number] = [28.0339, 1.6596]

    const map = L.map(divRef.current, {
      center: ALGERIA_CENTER,
      zoom: 5,
      zoomControl: true,
      attributionControl: true,
    })

    mapRef.current = map

    // Satellite tiles
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: '© Esri', maxZoom: 19 }
    ).addTo(map)

    // Labels overlay
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
      { attribution: '', maxZoom: 19, opacity: 0.7 }
    ).addTo(map)

    const bounds: [number, number][] = []

    // Add parcelles
    parcelles.forEach(p => {
      if (!p.geometry) return
      try {
        const color = TYPE_COLORS[p.type] || '#16a34a'
        const layer = L.geoJSON(p.geometry as any, {
          style: { color, weight: 2, opacity: 0.9, fillOpacity: 0.25, fillColor: color },
        }).bindPopup(`
          <div style="min-width:180px;font-family:Arial,sans-serif">
            <p style="font-weight:bold;margin:0 0 4px;font-size:13px">${p.nom}</p>
            <p style="margin:2px 0;font-size:11px;color:#666">Type: ${p.type}</p>
            ${p.culture_principale ? `<p style="margin:2px 0;font-size:11px;color:#666">Culture: ${p.culture_principale}</p>` : ''}
            <p style="margin:2px 0;font-size:11px;color:#166534;font-weight:600">${p.superficie?.toFixed(2)} ha</p>
            <p style="margin:2px 0;font-size:11px;color:#666">${p.wilaya} — ${p.commune}</p>
          </div>
        `).addTo(map)

        layersRef.current.push(layer)
        const gb = layer.getBounds()
        if (gb.isValid()) bounds.push(gb.getCenter())
      } catch { /* skip invalid geometry */ }
    })

    // Add ruchers
    const rucherIcon = L.divIcon({
      html: `<div style="font-size:22px;line-height:1">🐝</div>`,
      iconSize: [28, 28], iconAnchor: [14, 14],
      className: 'leaflet-emoji-icon',
    })
    ruchers.forEach(r => {
      if (!r.latitude || !r.longitude) return
      const marker = L.marker([r.latitude, r.longitude], { icon: rucherIcon })
        .bindPopup(`
          <div style="min-width:160px;font-family:Arial,sans-serif">
            <p style="font-weight:bold;margin:0 0 4px;font-size:13px">🐝 ${r.nom}</p>
            <p style="margin:2px 0;font-size:11px;color:#92400e;font-weight:600">${r.nombre_ruches} ruches</p>
            ${r.type_miel ? `<p style="margin:2px 0;font-size:11px;color:#666">${r.type_miel}</p>` : ''}
            <p style="margin:2px 0;font-size:11px;color:#666">${r.wilaya}</p>
          </div>
        `).addTo(map)
      layersRef.current.push(marker)
      bounds.push([r.latitude, r.longitude])
    })

    // Add elevage
    const elevageIcon = L.divIcon({
      html: `<div style="font-size:22px;line-height:1">🐄</div>`,
      iconSize: [28, 28], iconAnchor: [14, 14],
      className: 'leaflet-emoji-icon',
    })
    elevage.forEach(e => {
      if (!e.latitude || !e.longitude) return
      const marker = L.marker([e.latitude, e.longitude], { icon: elevageIcon })
        .bindPopup(`
          <div style="min-width:160px;font-family:Arial,sans-serif">
            <p style="font-weight:bold;margin:0 0 4px;font-size:13px">🐄 ${e.nom}</p>
            <p style="margin:2px 0;font-size:11px;color:#9a3412;font-weight:600">${e.nombre_tetes} têtes</p>
            ${e.race ? `<p style="margin:2px 0;font-size:11px;color:#666">${e.race}</p>` : ''}
            <p style="margin:2px 0;font-size:11px;color:#666">${e.wilaya}</p>
          </div>
        `).addTo(map)
      layersRef.current.push(marker)
      bounds.push([e.latitude, e.longitude])
    })

    // Fit bounds if we have data
    if (bounds.length > 0) {
      try {
        const lb = L.latLngBounds(bounds)
        map.fitBounds(lb, { padding: [40, 40], maxZoom: 14 })
      } catch { /* use default center */ }
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove()
        mapRef.current = null
      }
    }
  }, [])

  return <div ref={divRef} className="w-full h-full" />
}
