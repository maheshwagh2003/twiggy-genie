import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import { useApp } from '@/store/app'

const ICON = { success: CircleCheck, error: CircleAlert, info: Info }
const COLOR = { success: 'text-ok', error: 'text-danger', info: 'text-accent' }

export default function Toasts() {
  const toasts = useApp((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-4" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = ICON[t.kind] || Info
        return (
          <div key={t.id} className="rise pointer-events-auto flex max-w-md items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-medium shadow-lg">
            <Icon className={`h-4 w-4 shrink-0 ${COLOR[t.kind]}`} /><span className="truncate">{t.message}</span>
          </div>
        )
      })}
    </div>
  )
}