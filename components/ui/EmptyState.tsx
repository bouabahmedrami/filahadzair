// components/ui/EmptyState.tsx
import Link from 'next/link'
import { Plus } from 'lucide-react'

interface Props {
  emoji: string
  title: string
  description: string
  actionLabel: string
  actionHref: string
}

export default function EmptyState({ emoji, title, description, actionLabel, actionHref }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="text-6xl mb-4">{emoji}</div>
      <h3 className="text-xl font-bold text-gray-800 mb-2">{title}</h3>
      <p className="text-gray-500 text-sm mb-6 max-w-xs">{description}</p>
      <Link href={actionHref}
        className="flex items-center gap-2 px-6 py-3 bg-green-700 text-white rounded-xl text-sm font-semibold hover:bg-green-800 transition-colors">
        <Plus size={16} />
        {actionLabel}
      </Link>
    </div>
  )
}
