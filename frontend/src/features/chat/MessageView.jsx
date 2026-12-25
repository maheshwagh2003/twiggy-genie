import { memo } from 'react'
import { CircleAlert, Sparkles } from 'lucide-react'
import { Dots, Rich } from '@/components/ui'
import ToolTrace from './ToolTrace'
import { LiveTrackCard, MenuCard, OrderCard, PreviewCard, RestaurantCards, TrackCard } from './Cards'

function segments(parts) {
  const out = []
  for (const p of parts) {
    if (p.type === 'text') { if (p.text.trim()) out.push({ kind: 'text', text: p.text }) }
    else if (p.type === 'live') out.push({ kind: 'live', orderId: p.orderId })
    else {
      const last = out[out.length - 1]
      if (last?.kind === 'tools') last.parts.push(p)
      else out.push({ kind: 'tools', parts: [p] })
    }
  }
  return out
}

function ToolCards({ parts, pendingId }) {
  return parts.filter((p) => p.status === 'ok' && p.data).map((p) => {
    switch (p.name) {
      case 'search_restaurants': return <RestaurantCards key={p.id} data={p.data} />
      case 'get_menu': return <MenuCard key={p.id} data={p.data} />
      case 'preview_order': return <PreviewCard key={p.id} part={p} pending={p.id === pendingId} />
      case 'place_order':
      case 'cancel_order': return <OrderCard key={p.id} data={p.data} />
      case 'track_order': return <TrackCard key={p.id} data={p.data} />
      default: return null
    }
  })
}

// memo: during streaming only the message being written re-renders.
export default memo(function MessageView({ message, pendingId }) {
  if (message.role === 'user') {
    return (
      <div className="rise flex justify-end">
        <div className="max-w-[88%] whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-brand px-4 py-2.5 text-[15px] text-white sm:max-w-[80%]">
          {message.parts[0]?.text}
        </div>
      </div>
    )
  }

  const last = message.parts[message.parts.length - 1]
  const waiting = message.pending && !message.error && (!last || (last.type === 'tool' && last.status !== 'running'))
  const segs = segments(message.parts)
  if (!segs.length && !waiting && !message.error) return null

  return (
    <div className="rise flex gap-2.5">
      <div className="mt-0.5 hidden h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand/10 text-accent sm:grid"><Sparkles className="h-4 w-4" /></div>
      <div className="min-w-0 max-w-full flex-1 space-y-2">
        {segs.map((s, i) => s.kind === 'text' ? (
          <div key={i} className="w-fit max-w-full rounded-2xl rounded-tl-sm border border-line bg-surface px-4 py-2.5 text-[15px] leading-relaxed"><Rich text={s.text} /></div>
        ) : s.kind === 'live' ? (
          <LiveTrackCard key={i} orderId={s.orderId} />
        ) : (
          <div key={i} className="space-y-2"><ToolTrace parts={s.parts} /><ToolCards parts={s.parts} pendingId={pendingId} /></div>
        ))}
        {waiting && <div className="w-fit rounded-2xl border border-line bg-surface px-3"><Dots /></div>}
        {message.error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl bg-danger/10 px-4 py-2.5 text-sm text-danger"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />{message.error}</div>
        )}
      </div>
    </div>
  )
})