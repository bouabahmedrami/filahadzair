// app/dashboard/parametres/page.tsx
'use client'

import { useEffect, useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import {
  User, Lock, Bell, Trash2, Shield, MapPin, Phone,
  Loader2, Eye, EyeOff, LogOut, Save, Camera,
  Carrot, Beef, Wheat, Calendar, Languages
} from 'lucide-react'
import { getProfile, updateProfile, updatePassword, getAccountStats } from '@/lib/api/profile'
import { createClient } from '@/lib/supabase/client'
import { WILAYAS, getCommunesByWilaya } from '@/lib/algeria'
import { toast } from 'sonner'
import type { Profile } from '@/types'

type Tab = 'profil' | 'securite' | 'notifications' | 'compte'
type Lang = 'fr' | 'ar'

const ROLES = [
  { value: 'agent',       label: 'Agent DSA',          labelAr: 'عون المصلحة',    desc: 'Agent de la Direction des Services Agricoles' },
  { value: 'inspecteur',  label: 'Inspecteur',         labelAr: 'مفتش',           desc: 'Inspection et controle agricole' },
  { value: 'superviseur', label: 'Superviseur Wilaya', labelAr: 'مشرف الولاية',   desc: 'Supervision de la wilaya entiere' },
  { value: 'admin',       label: 'Admin National',     labelAr: 'مدير وطني',      desc: 'Administration nationale' },
]

const TABS = [
  { id: 'profil',        icon: User,   label: 'Mon profil',    labelAr: 'ملفي الشخصي' },
  { id: 'securite',      icon: Lock,   label: 'Securite',      labelAr: 'الامان' },
  { id: 'notifications', icon: Bell,   label: 'Notifications', labelAr: 'الاشعارات' },
  { id: 'compte',        icon: Shield, label: 'Mon compte',    labelAr: 'حسابي' },
]

export default function ParametresPage() {
  const [activeTab, setActiveTab] = useState<Tab>('profil')
  const [profile, setProfile]     = useState<Profile | null>(null)
  const [stats, setStats]         = useState<any>(null)
  const [loading, setLoading]     = useState(true)
  const [lang, setLang]           = useState<Lang>('fr')
  const router = useRouter()

  const load = async () => {
    setLoading(true)
    try {
      const [p, s] = await Promise.all([getProfile(), getAccountStats()])
      setProfile(p)
      setStats(s)
    } catch { router.push('/auth/login') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const t = (fr: string, ar: string) => lang === 'ar' ? ar : fr

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="animate-spin text-yellow-500" size={32}/>
    </div>
  )
  if (!profile) return null

  return (
    <div className="p-6 max-w-5xl mx-auto" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900">{t('Parametres', 'الاعدادات')}</h1>
          <p className="text-sm text-gray-500 mt-1">{t('Gerez votre profil et preferences', 'ادارة ملفك الشخصي وتفضيلاتك')}</p>
        </div>
        <button onClick={() => setLang(l => l === 'fr' ? 'ar' : 'fr')}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border-2 font-bold text-sm transition-all hover:scale-105"
          style={{borderColor:'#c9a84c', color:'#0d2b1a', background:'rgba(201,168,76,0.1)'}}>
          <Languages size={16}/>
          {lang === 'fr' ? 'العربية' : 'Français'}
        </button>
      </div>

      <div className="flex gap-6">
        <aside className="w-56 flex-shrink-0 space-y-2">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 text-center mb-4">
            <ProfileAvatar profile={profile} onUpdated={load} lang={lang}/>
            <p className="font-bold text-gray-800 mt-3">{profile.full_name}</p>
            <p className="text-xs mt-0.5" style={{color:'#c9a84c'}}>
              {ROLES.find(r => r.value === profile.role)?.[lang === 'ar' ? 'labelAr' : 'label'] || profile.role}
            </p>
            {profile.wilaya && (
              <p className="text-xs text-gray-400 mt-1 flex items-center justify-center gap-1">
                <MapPin size={10}/> {profile.wilaya}
              </p>
            )}
          </div>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as Tab)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all"
              style={{
                background: activeTab === tab.id ? 'rgba(201,168,76,0.15)' : 'transparent',
                color: activeTab === tab.id ? '#0d2b1a' : '#6b7280',
                fontWeight: activeTab === tab.id ? 700 : 500,
              }}>
              <tab.icon size={16} style={{color: activeTab === tab.id ? '#c9a84c' : '#9ca3af'}}/>
              {t(tab.label, tab.labelAr)}
            </button>
          ))}
        </aside>

        <main className="flex-1 min-w-0">
          {activeTab === 'profil'        && <ProfilTab        profile={profile} onUpdated={load} lang={lang} t={t}/>}
          {activeTab === 'securite'      && <SecuriteTab      lang={lang} t={t}/>}
          {activeTab === 'notifications' && <NotificationsTab lang={lang} t={t}/>}
          {activeTab === 'compte'        && <CompteTab        profile={profile} stats={stats} lang={lang} t={t}/>}
        </main>
      </div>
    </div>
  )
}

function ProfileAvatar({ profile, onUpdated, lang }: { profile: Profile; onUpdated: () => void; lang: Lang }) {
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 5 * 1024 * 1024) { toast.error('Max 5MB'); return }
    setUploading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Non connecte')
      const ext = file.name.split('.').pop()
      const path = `avatars/${user.id}.${ext}`
      const { error: upErr } = await supabase.storage.from('photos-proprietaires').upload(path, file, { upsert: true })
      if (upErr) throw upErr
      const { data: { publicUrl } } = supabase.storage.from('photos-proprietaires').getPublicUrl(path)
      await supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', user.id)
      toast.success(lang === 'ar' ? 'تم تحديث الصورة' : 'Photo mise a jour !')
      onUpdated()
    } catch (err: any) {
      toast.error(err.message)
    } finally { setUploading(false) }
  }

  const initials = profile.full_name?.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2) || '?'

  return (
    <div className="relative inline-block">
      {(profile as any).avatar_url ? (
        <img src={(profile as any).avatar_url} alt={profile.full_name}
          className="w-20 h-20 rounded-2xl object-cover border-4 mx-auto"
          style={{borderColor:'rgba(201,168,76,0.3)'}}/>
      ) : (
        <div className="w-20 h-20 rounded-2xl flex items-center justify-center mx-auto text-2xl font-extrabold text-white"
          style={{background:'linear-gradient(135deg, #1a4a2e, #0d2b1a)'}}>
          {initials}
        </div>
      )}
      <button onClick={() => inputRef.current?.click()} disabled={uploading}
        className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center shadow-lg border-2 border-white"
        style={{background:'#c9a84c'}}>
        {uploading ? <Loader2 size={12} className="animate-spin text-white"/> : <Camera size={12} className="text-white"/>}
      </button>
      <input ref={inputRef} type="file" accept="image/*" className="hidden" onChange={handleUpload}/>
    </div>
  )
}

function ProfilTab({ profile, onUpdated, lang, t }: { profile: Profile; onUpdated: () => void; lang: Lang; t: Function }) {
  const [form, setForm] = useState({
    full_name: profile.full_name || '',
    phone:     profile.phone    || '',
    role:      profile.role     || 'agent',
    wilaya:    profile.wilaya   || '',
    commune:   profile.commune  || '',
  })
  const [saving, setSaving] = useState(false)
  const u = (f: string, v: string) => setForm(p => ({ ...p, [f]: v }))
  const communes = form.wilaya ? getCommunesByWilaya(form.wilaya) : []

  const handleSave = async () => {
    if (!form.full_name.trim()) { toast.error(lang === 'ar' ? 'الاسم مطلوب' : 'Le nom est requis'); return }
    setSaving(true)
    try {
      await updateProfile(form)
      toast.success(lang === 'ar' ? 'تم التحديث' : 'Profil mis a jour !')
      onUpdated()
    } catch (e: any) { toast.error(e.message)
    } finally { setSaving(false) }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h2 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
        <User size={16} style={{color:'#c9a84c'}}/> {t('Informations personnelles', 'المعلومات الشخصية')}
      </h2>
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">{t('Nom complet', 'الاسم الكامل')}</label>
          <input value={form.full_name} onChange={e => u('full_name', e.target.value)}
            className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-1.5">{t('Telephone', 'الهاتف')}</label>
          <div className="relative">
            <Phone size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
            <input value={form.phone} onChange={e => u('phone', e.target.value)} placeholder="0555 000 000"
              className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-gray-500 mb-2">{t('Role', 'الدور')}</label>
          <div className="grid grid-cols-2 gap-2">
            {ROLES.map(r => (
              <button key={r.value} type="button" onClick={() => u('role', r.value)}
                className="flex items-start gap-3 p-3 rounded-xl border-2 text-left transition-all"
                style={{borderColor: form.role === r.value ? '#c9a84c' : '#e5e7eb', background: form.role === r.value ? 'rgba(201,168,76,0.1)' : 'white'}}>
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 font-bold text-xs text-white"
                  style={{background: form.role === r.value ? '#c9a84c' : '#9ca3af'}}>
                  {r.value[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-xs text-gray-800">{lang === 'ar' ? r.labelAr : r.label}</p>
                  <p className="text-xs text-gray-400 mt-0.5 leading-tight">{r.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">{t('Wilaya', 'الولاية')}</label>
            <select value={form.wilaya} onChange={e => { u('wilaya', e.target.value); u('commune', '') }}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 bg-white">
              <option value="">{t('Selectionner...', 'اختر...')}</option>
              {WILAYAS.map((w: any) => <option key={w.code} value={w.nom}>{w.nom}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">{t('Commune', 'البلدية')}</label>
            <select value={form.commune} onChange={e => u('commune', e.target.value)} disabled={!form.wilaya}
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400 bg-white disabled:opacity-50">
              <option value="">{t('Selectionner...', 'اختر...')}</option>
              {communes.map((c: string) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </div>
      <div className="flex justify-end mt-6">
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
          style={{background:'#c9a84c', color:'#0d2b1a'}}>
          {saving ? <Loader2 size={15} className="animate-spin"/> : <Save size={15}/>}
          {t('Enregistrer', 'حفظ')}
        </button>
      </div>
    </div>
  )
}

function SecuriteTab({ lang, t }: { lang: Lang; t: Function }) {
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [show, setShow] = useState({ current: false, next: false })
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (form.next !== form.confirm) { toast.error(lang === 'ar' ? 'كلمات المرور غير متطابقة' : 'Les mots de passe ne correspondent pas'); return }
    if (form.next.length < 6) { toast.error(lang === 'ar' ? '6 احرف على الاقل' : 'Minimum 6 caracteres'); return }
    setSaving(true)
    try {
      await updatePassword(form.current, form.next)
      toast.success(lang === 'ar' ? 'تم تغيير كلمة المرور' : 'Mot de passe modifie !')
      setForm({ current: '', next: '', confirm: '' })
    } catch (e: any) { toast.error(e.message)
    } finally { setSaving(false) }
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h2 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
        <Lock size={16} style={{color:'#c9a84c'}}/> {t('Changer le mot de passe', 'تغيير كلمة المرور')}
      </h2>
      <div className="space-y-4 max-w-sm">
        {[
          { key: 'current', label: t('Mot de passe actuel', 'كلمة المرور الحالية'),   sk: 'current' as const },
          { key: 'next',    label: t('Nouveau mot de passe', 'كلمة المرور الجديدة'),  sk: 'next' as const },
          { key: 'confirm', label: t('Confirmer', 'تأكيد كلمة المرور'),               sk: 'next' as const },
        ].map(f => (
          <div key={f.key}>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">{f.label}</label>
            <div className="relative">
              <input type={show[f.sk] ? 'text' : 'password'}
                value={(form as any)[f.key]} onChange={e => setForm(p => ({...p, [f.key]: e.target.value}))}
                className="w-full px-4 py-2.5 pr-10 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-yellow-400"/>
              <button type="button" onClick={() => setShow(p => ({...p, [f.sk]: !p[f.sk]}))}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
                {show[f.sk] ? <EyeOff size={15}/> : <Eye size={15}/>}
              </button>
            </div>
          </div>
        ))}
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold hover:scale-105 transition-all disabled:opacity-60"
          style={{background:'#c9a84c', color:'#0d2b1a'}}>
          {saving ? <Loader2 size={15} className="animate-spin"/> : <Save size={15}/>}
          {t('Mettre a jour', 'تحديث')}
        </button>
      </div>
    </div>
  )
}

function NotificationsTab({ lang, t }: { lang: Lang; t: Function }) {
  const [prefs, setPrefs] = useState({ production_alerts: true, weekly_summary: true, new_records: false })
  const toggle = (k: string) => setPrefs(p => ({...p, [k]: !(p as any)[k]}))
  const items = [
    { key: 'production_alerts', label: t('Alertes production', 'تنبيهات الانتاج'),          desc: t('Rappel mise a jour tous les 3 mois', 'تذكير بتحديث الانتاج كل 3 اشهر') },
    { key: 'weekly_summary',    label: t('Resume hebdomadaire', 'ملخص اسبوعي'),              desc: t('Resume de votre activite chaque semaine', 'ملخص نشاطك كل اسبوع') },
    { key: 'new_records',       label: t('Nouveaux enregistrements', 'سجلات جديدة'),         desc: t('Notification lors d un ajout', 'اشعار عند اضافة سجل جديد') },
  ]
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <h2 className="font-bold text-gray-800 mb-5 flex items-center gap-2">
        <Bell size={16} style={{color:'#c9a84c'}}/> {t('Preferences de notifications', 'تفضيلات الاشعارات')}
      </h2>
      <div className="space-y-3">
        {items.map(item => (
          <div key={item.key} className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:bg-gray-50">
            <div>
              <p className="font-semibold text-sm text-gray-800">{item.label}</p>
              <p className="text-xs text-gray-400 mt-0.5">{item.desc}</p>
            </div>
            <button onClick={() => toggle(item.key)}
              className="relative w-11 h-6 rounded-full transition-all flex-shrink-0"
              style={{background: (prefs as any)[item.key] ? '#c9a84c' : '#d1d5db'}}>
              <span className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all"
                style={{left: (prefs as any)[item.key] ? '22px' : '2px'}}/>
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function CompteTab({ profile, stats, lang, t }: { profile: Profile; stats: any; lang: Lang; t: Function }) {
  const supabase = createClient()
  const router = useRouter()

  const statCards = [
    { label: t('Legumes & Fruits', 'خضروات وفواكه'), icon: Carrot, color: '#f97316', bg: '#fff7ed', value: stats?.cultures ?? 0 },
    { label: t('Elevage',          'تربية الماشية'), icon: Beef,   color: '#b45309', bg: '#fef3c7', value: stats?.elevage  ?? 0 },
    { label: t('Cereales',         'الحبوب'),        icon: Wheat,  color: '#a16207', bg: '#fefce8', value: stats?.cereales ?? 0 },
  ]

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
          <Shield size={16} style={{color:'#c9a84c'}}/> {t('Resume du compte', 'ملخص الحساب')}
        </h2>
        <div className="grid grid-cols-3 gap-3 mb-4">
          {statCards.map(s => (
            <div key={s.label} className="rounded-2xl p-4 text-center border" style={{background:s.bg, borderColor:s.color+'30'}}>
              <s.icon size={22} className="mx-auto mb-2" style={{color:s.color}}/>
              <div className="text-2xl font-extrabold" style={{color:s.color}}>{s.value}</div>
              <div className="text-xs font-semibold mt-0.5" style={{color:s.color}}>{s.label}</div>
            </div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400 bg-gray-50 rounded-xl px-4 py-2.5">
          <Calendar size={13}/>
          {t('Membre depuis le', 'عضو منذ')} <b className="text-gray-600 ml-1">{new Date(profile.created_at).toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', {day:'numeric', month:'long', year:'numeric'})}</b>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-red-100 shadow-sm p-6">
        <h2 className="font-bold text-red-600 mb-4 flex items-center gap-2">
          <Trash2 size={16}/> {t('Zone dangereuse', 'منطقة خطرة')}
        </h2>
        <div className="space-y-3">
          <button onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-gray-200 text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-all">
            <LogOut size={15} className="text-gray-400"/>
            {t('Se deconnecter', 'تسجيل الخروج')}
          </button>
          <button onClick={() => toast.error(t('Contactez un administrateur', 'تواصل مع المشرف لحذف الحساب'))}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl border border-red-200 text-sm font-semibold text-red-600 hover:bg-red-50 transition-all">
            <Trash2 size={15}/>
            {t('Supprimer mon compte', 'حذف حسابي')}
          </button>
        </div>
      </div>
    </div>
  )
}
