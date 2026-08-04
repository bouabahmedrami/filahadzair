// app/api/export/excel/route.ts
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })

  const [parcelles, ruchers, elevage, profile] = await Promise.all([
    supabase.from('parcelles').select('*').eq('user_id', user.id),
    supabase.from('ruchers').select('*').eq('user_id', user.id),
    supabase.from('elevage').select('*').eq('user_id', user.id),
    supabase.from('profiles').select('*').eq('id', user.id).single(),
  ])

  // Build Excel in-memory using ExcelJS (lighter than openpyxl for JS)
  // We serialize as JSON and return — the client builds with SheetJS
  return NextResponse.json({
    parcelles: parcelles.data || [],
    ruchers:   ruchers.data   || [],
    elevage:   elevage.data   || [],
    profile:   profile.data,
    generated_at: new Date().toISOString(),
  })
}
