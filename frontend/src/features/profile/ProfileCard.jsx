import { SlidersHorizontal } from 'lucide-react'
import { Button, Pill } from '@/components/ui'
import { inr } from '@/lib/utils'
import { useApp } from '@/store/app'

export default function ProfileCard() {
  const p = useApp((s) => s.profile)
  if (!p) return null
  return (
    <section className="shrink-0 border-b border-line px-4 py-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-faint">Your profile</h3>
        <Button variant="ghost" size="sm" onClick={() => useApp.getState().setProfileOpen(true)}><SlidersHorizontal className="h-3.5 w-3.5" />Edit</Button>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Pill tone="green">{p.diet}</Pill>
        {p.city && <Pill>{p.city}</Pill>}
        {p.default_budget != null && <Pill tone="orange">Budget {inr(p.default_budget)}</Pill>}
        {(p.allergens || []).map((a) => <Pill key={a} tone="red">no {a.replace('_', ' ')}</Pill>)}
      </div>
    </section>
  )
}