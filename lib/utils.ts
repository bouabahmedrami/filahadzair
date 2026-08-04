// lib/utils.ts
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatSuperficie(hectares: number): string {
  if (hectares >= 1) {
    return `${hectares.toFixed(2)} ha`
  }
  return `${(hectares * 10000).toFixed(0)} m²`
}

export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('fr-DZ', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  })
}

export function getTypeColor(type: string): string {
  const colors: Record<string, string> = {
    culture: '#22c55e',
    paturage: '#84cc16',
    verger: '#f97316',
    'jachère': '#94a3b8',
    laitier: '#3b82f6',
    viande: '#ef4444',
    mixte: '#8b5cf6',
  }
  return colors[type] || '#6b7280'
}

export function getTypeLabel(type: string): string {
  const labels: Record<string, string> = {
    culture: 'Culture',
    paturage: 'Pâturage',
    verger: 'Verger',
    'jachère': 'Jachère',
    laitier: 'Laitier',
    viande: 'Viande',
    mixte: 'Mixte',
    moderne: 'Moderne',
    traditionnelle: 'Traditionnelle',
  }
  return labels[type] || type
}
