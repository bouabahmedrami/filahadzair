// components/ui/InstallPWA.tsx
'use client'

import { useEffect, useState } from 'react'
import { Download, X, Smartphone } from 'lucide-react'

export default function InstallPWA() {
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null)
  const [show, setShow] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  useEffect(() => {
    // Check if already installed or dismissed
    const isDismissed = localStorage.getItem('pwa-install-dismissed') === 'true'
    if (isDismissed) return

    // Check if already running as PWA
    if (window.matchMedia('(display-mode: standalone)').matches) return

    const handler = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e)
      // Show prompt after a small delay
      setTimeout(() => setShow(true), 3000)
    }

    window.addEventListener('beforeinstallprompt', handler)
    return () => window.removeEventListener('beforeinstallprompt', handler)
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    deferredPrompt.prompt()
    const { outcome } = await deferredPrompt.userChoice
    if (outcome === 'accepted') {
      setShow(false)
      setDeferredPrompt(null)
    }
  }

  const handleDismiss = () => {
    setShow(false)
    setDismissed(true)
    localStorage.setItem('pwa-install-dismissed', 'true')
  }

  if (!show || dismissed) return null

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-full max-w-sm px-4 animate-in slide-in-from-bottom-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-100 p-5">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-green-700 rounded-xl flex items-center justify-center shrink-0">
            <Smartphone size={22} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-gray-900 text-sm">Installer FilahaDzair</p>
            <p className="text-gray-500 text-xs mt-0.5 leading-relaxed">
              Installez l'application sur votre téléphone pour y accéder hors-ligne, même sans internet.
            </p>
          </div>
          <button onClick={handleDismiss}
            className="text-gray-400 hover:text-gray-600 transition-colors shrink-0 mt-0.5">
            <X size={18} />
          </button>
        </div>

        <div className="flex gap-2 mt-4">
          <button onClick={handleDismiss}
            className="flex-1 py-2 text-sm text-gray-500 font-medium rounded-xl border border-gray-200 hover:bg-gray-50 transition-colors">
            Plus tard
          </button>
          <button onClick={handleInstall}
            className="flex-1 py-2 text-sm font-semibold bg-green-700 text-white rounded-xl hover:bg-green-800 transition-colors flex items-center justify-center gap-1.5">
            <Download size={15} />
            Installer
          </button>
        </div>
      </div>
    </div>
  )
}
