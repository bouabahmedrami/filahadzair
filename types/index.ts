// types/index.ts

export type UserRole = 'agent' | 'inspecteur' | 'superviseur' | 'admin'

export interface Profile {
  id: string
  email: string
  full_name: string
  phone?: string
  role: UserRole
  wilaya?: string
  commune?: string
  created_at: string
}

export interface Parcelle {
  id: string
  user_id: string
  nom: string
  proprietaire: string
  type: 'culture' | 'paturage' | 'jachère' | 'verger'
  culture_principale?: string
  superficie: number // hectares
  geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon
  wilaya: string
  commune: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface Rucher {
  id: string
  user_id: string
  nom: string
  proprietaire: string
  nombre_ruches: number
  type_miel?: string
  type_ruche?: 'moderne' | 'traditionnelle' | 'mixte'
  transhumance: boolean
  latitude: number
  longitude: number
  wilaya: string
  commune: string
  notes?: string
  created_at: string
  updated_at: string
}

export interface Elevage {
  id: string
  user_id: string
  nom: string
  proprietaire: string
  type: 'laitier' | 'viande' | 'mixte'
  race?: string
  nombre_tetes: number
  geometry?: GeoJSON.Polygon
  latitude: number
  longitude: number
  wilaya: string
  commune: string
  superficie_paturage?: number
  notes?: string
  created_at: string
  updated_at: string
}

export interface StatsDashboard {
  total_superficie: number
  total_parcelles: number
  total_ruchers: number
  total_ruches: number
  total_elevages: number
  total_tetes: number
  repartition_cultures: { culture: string; superficie: number }[]
  parcelles_par_commune: { commune: string; count: number; superficie: number }[]
}

export type MapLayer = 'parcelles' | 'ruchers' | 'elevage' | 'all'

export interface SearchFilters {
  query?: string
  type?: 'parcelle' | 'rucher' | 'elevage'
  wilaya?: string
  commune?: string
  culture?: string
}

// ─── Sharing ──────────────────────────────────────────────────────────────────

export interface SharedLink {
  id: string
  user_id: string
  token: string
  label: string
  description?: string
  share_parcelles: boolean
  share_ruchers: boolean
  share_elevage: boolean
  share_stats: boolean
  expires_at?: string | null
  is_active: boolean
  password?: string | null
  max_views?: number | null
  view_count: number
  created_at: string
  updated_at: string
}

export interface SharedData {
  link: Pick<SharedLink, 'id' | 'label' | 'description' | 'share_parcelles' | 'share_ruchers' | 'share_elevage' | 'share_stats' | 'expires_at' | 'view_count'>
  owner: { full_name: string; role: string; wilaya?: string; commune?: string }
  parcelles: Parcelle[]
  ruchers: Rucher[]
  elevage: Elevage[]
}

// ─── Notifications ────────────────────────────────────────────────────────────

export type NotificationType = 'info' | 'success' | 'warning' | 'alert' | 'saison' | 'sync' | 'partage' | 'system'

export interface Notification {
  id: string
  user_id: string
  type: NotificationType
  title: string
  body: string
  icon?: string
  link?: string
  is_read: boolean
  created_at: string
}
