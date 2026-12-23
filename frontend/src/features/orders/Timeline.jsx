import { cn, clock } from '@/lib/utils'

const STAGES = [
  ['PLACED', 'Order placed'], ['ACCEPTED', 'Restaurant accepted'], ['PREPARING', 'Preparing your food'],
  ['OUT_FOR_DELIVERY', 'Out for delivery'], ['DELIVERED', 'Delivered'],
]

export default function Timeline({ history = [], status }) {
  const at = Object.fromEntries(history.map((h) => [h.status, h.occurred_at]))
  const cancelled = status === 'CANCELLED'
  const stages = cancelled ? [...STAGES.filter(([k]) => at[k]), ['CANCELLED', 'Order cancelled']] : STAGES
  const idx = stages.findIndex(([k]) => k === status)
  return (
    <ol>
      {stages.map(([k, label], i) => {
        const done = i <= idx
        const live = i === idx && !['DELIVERED', 'CANCELLED'].includes(status)
        return (
          <li key={k} className="relative flex gap-3 pb-4 last:pb-0">
            {i < stages.length - 1 && <span className={cn('absolute left-[7px] top-4 h-full w-0.5', i < idx ? 'bg-brand' : 'bg-line')} />}
            <span className={cn('relative z-10 mt-0.5 h-4 w-4 shrink-0 rounded-full border-2',
              done ? (k === 'CANCELLED' ? 'border-danger bg-danger' : 'border-brand bg-brand') : 'border-line bg-surface',
              live && 'ring-4 ring-brand/20')} />
            <div className="flex-1">
              <p className={cn('text-sm', done ? 'font-semibold' : 'text-ink-faint')}>{label}</p>
              {at[k] && <p className="text-[11px] text-ink-faint">{clock(at[k])}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}