# 🌾 FilahaDzair

Plateforme web gratuite et intelligente pour les agriculteurs algériens.

## Stack technique

- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS
- **Backend/DB**: Supabase (PostgreSQL + PostGIS + Auth + RLS)
- **Carte**: Leaflet.js + leaflet-draw + ESRI World Imagery
- **Charts**: Recharts
- **Polices**: Tajawal (Google Fonts — Arabic + Latin)
- **PWA**: next-pwa (mode hors ligne)

## Structure du projet

```
filahadzair/
├── app/
│   ├── page.tsx                  # Landing page
│   ├── layout.tsx                # Root layout
│   ├── globals.css               # Styles globaux + design tokens
│   ├── auth/
│   │   ├── login/page.tsx        # Page connexion
│   │   └── register/page.tsx     # Page inscription
│   └── dashboard/
│       ├── layout.tsx            # Sidebar + auth guard
│       ├── page.tsx              # Tableau de bord (stats)
│       ├── map/page.tsx          # Carte interactive
│       ├── parcelles/page.tsx    # Liste parcelles
│       ├── apiculture/page.tsx   # Gestion ruchers
│       ├── elevage/page.tsx      # Gestion élevage
│       ├── recherche/page.tsx    # Recherche intelligente
│       └── statistiques/page.tsx # Statistiques avancées
├── components/
│   ├── map/
│   │   └── MapComponent.tsx      # Leaflet map (dynamic import)
│   └── forms/
│       ├── ParcelleFormModal.tsx  # Formulaire parcelle
│       ├── RucherFormModal.tsx    # Formulaire rucher
│       └── ElevageFormModal.tsx   # Formulaire élevage
├── lib/
│   ├── supabase/
│   │   ├── client.ts             # Client navigateur
│   │   ├── server.ts             # Client serveur
│   │   └── schema.sql            # Schema DB complet
│   ├── api/
│   │   ├── parcelles.ts          # CRUD parcelles
│   │   ├── ruchers.ts            # CRUD ruchers
│   │   ├── elevage.ts            # CRUD élevage
│   │   └── stats.ts              # Statistiques dashboard
│   ├── algeria.ts                # Wilayas, cultures, données DZ
│   └── utils.ts                  # Helpers
├── hooks/
│   └── useAuth.ts                # Auth hook
└── types/
    └── index.ts                  # Types TypeScript
```

## Installation

### 1. Créer le projet Next.js

```bash
npx create-next-app@14 filahadzair --typescript --tailwind --app --src-dir no
cd filahadzair
```

### 2. Copier les fichiers de ce projet

Copiez tous les fichiers dans le répertoire du projet.

### 3. Installer les dépendances

```bash
npm install @supabase/supabase-js @supabase/ssr leaflet react-leaflet leaflet-draw @turf/turf recharts lucide-react clsx tailwind-merge react-hook-form zod @hookform/resolvers sonner next-pwa

npm install -D @types/leaflet @types/leaflet-draw
```

### 4. Configurer Supabase

1. Créez un projet sur [supabase.com](https://supabase.com)
2. Activez l'extension PostGIS : SQL Editor → `CREATE EXTENSION postgis;`
3. Exécutez `lib/supabase/schema.sql` dans l'éditeur SQL
4. Copiez `.env.local.example` → `.env.local` et remplissez vos clés

```bash
cp .env.local.example .env.local
```

### 5. Lancer en développement

```bash
npm run dev
```

Ouvrez [http://localhost:3000](http://localhost:3000)

## Fonctionnalités implémentées

- ✅ Landing page (page d'accueil)
- ✅ Authentification (connexion / inscription avec rôles)
- ✅ Dashboard avec statistiques en temps réel
- ✅ Carte interactive satellite (ESRI) avec Leaflet
- ✅ Dessin de polygones pour parcelles (leaflet-draw)
- ✅ Placement de marqueurs pour ruchers et élevage
- ✅ Popups informatifs sur la carte
- ✅ Filtrage des couches (parcelles / ruchers / élevage)
- ✅ Formulaires modaux pour chaque type
- ✅ Recherche multi-critères
- ✅ Row Level Security (chaque user voit ses données)
- ✅ 48 wilayas algériennes
- ✅ Calcul automatique superficie (PostGIS)

## À compléter

- [ ] Pages liste parcelles / apiculture / élevage (CRUD complet)
- [ ] Page statistiques avancées
- [ ] Page paramètres profil
- [ ] Mode hors ligne (PWA)
- [ ] Export PDF / Excel
- [ ] NDVI (santé des cultures)
- [ ] Partage en lecture seule

## Développé par

**Geo Dzair Solutions** — Startup algérienne labellisée
