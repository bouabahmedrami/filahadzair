// app/page.tsx
import Link from 'next/link'
import Image from 'next/image'
import { MapPin, Leaf, BarChart3, Shield, Wifi, Users } from 'lucide-react'

export default function LandingPage() {
  return (
    <div className="min-h-screen" style={{background: 'linear-gradient(135deg, #0d2b1a 0%, #1a4a2e 50%, #0d2b1a 100%)'}}>
      {/* Header */}
      <header className="px-6 py-5 flex items-center justify-between max-w-6xl mx-auto">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="FilahaDzair" width={48} height={48} className="rounded-xl" />
          <span className="font-bold text-xl tracking-tight" style={{color: '#c9a84c'}}>FilahaDzair</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/auth/login"
            className="px-4 py-2 text-sm font-medium transition-colors"
            style={{color: '#c9a84c'}}>
            Connexion
          </Link>
          <Link href="/auth/register"
            className="px-5 py-2.5 rounded-xl text-sm font-bold transition-colors"
            style={{background: '#c9a84c', color: '#0d2b1a'}}>
            S'inscrire
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-20 pb-24 text-center">
        <div className="flex justify-center mb-8">
          <Image src="/logo.png" alt="FilahaDzair Logo" width={120} height={120} className="rounded-2xl shadow-2xl" />
        </div>
        <h1 className="text-5xl md:text-6xl font-extrabold text-white leading-tight mb-6">
          Gérez vos terres agricoles<br />
          <span style={{color: '#c9a84c'}}>de manière intelligente</span>
        </h1>
        <p className="text-xl max-w-2xl mx-auto mb-10 leading-relaxed" style={{color: '#a8c5b0'}}>
          FilahaDzair — la plateforme dédiée aux agents et responsables du secteur agricole algérien.
          Élevage & terres agricoles : gestion complète du bétail et des parcelles, tout sur une carte interactive.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="/auth/register"
            className="px-8 py-4 rounded-2xl text-lg font-bold transition-all hover:scale-105 shadow-lg"
            style={{background: '#c9a84c', color: '#0d2b1a'}}>
            Créer mon compte
          </Link>
          <Link href="/auth/login"
            className="px-8 py-4 text-white rounded-2xl text-lg font-bold transition-all border"
            style={{background: 'rgba(201,168,76,0.1)', borderColor: 'rgba(201,168,76,0.4)'}}>
            Se connecter
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: MapPin,   title: 'Carte interactive',    desc: 'Visualisez les parcelles, ruchers et élevages sur une carte satellite haute résolution.' },
            { icon: BarChart3,title: 'Statistiques avancées',desc: 'Tableaux de bord avec superficie totale, répartition des cultures, densité bovine.' },
            { icon: Wifi,     title: 'Mode hors ligne (PWA)',desc: 'Fonctionne sans internet dans les zones rurales. Synchronisation automatique.' },
            { icon: Users,    title: 'Accès institutionnel', desc: 'Réservé aux agents et responsables du secteur agricole gouvernemental.' },
            { icon: Leaf,     title: 'Apiculture & Élevage', desc: 'Gestion complète des ruchers (transhumance, type de miel) et du bétail.' },
            { icon: Shield,   title: 'Sécurisé & Privé',     desc: 'Données sécurisées. Partage en lecture seule avec les services compétents.' },
          ].map((feature, i) => (
            <div key={i} className="p-6 rounded-2xl border transition-colors"
              style={{background: 'rgba(201,168,76,0.08)', borderColor: 'rgba(201,168,76,0.2)'}}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4"
                style={{background: 'rgba(201,168,76,0.15)'}}>
                <feature.icon className="w-6 h-6" style={{color: '#c9a84c'}} />
              </div>
              <h3 className="text-white font-bold text-lg mb-2">{feature.title}</h3>
              <p className="text-sm leading-relaxed" style={{color: '#a8c5b0'}}>{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t px-6 py-8 text-center text-sm" style={{borderColor: 'rgba(201,168,76,0.2)', color: '#c9a84c88'}}>
        <p>© 2026 FilahaDzair — Geo Dzair Solutions. Tous droits réservés.</p>
      </footer>
    </div>
  )
}
