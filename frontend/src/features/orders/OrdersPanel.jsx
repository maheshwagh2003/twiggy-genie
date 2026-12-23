import { useCallback, useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Button, StatusPill } from '@/components/ui'
import { usePolling } from '@/lib/hooks'
import { cn, inr } from '@/lib/utils'
import { api } from '@/services/api'
import { useApp } from '@/store/app'
import Timeline from './Timeline'

const TERMINAL = ['DELIVERED', 'CANCELLED']

function OrderRow({ order, open, onToggle }) {
  const [track, setTrack] = useState(null)
  const status = track?.status ?? order.status
  const terminal = TERMINAL.includes(status)

  const load = useCallback(async () => { try { setTrack(await api.track(order.id)) } catch { /* ignore */ } }, [order.id])
  useEffect(() => { if (open) load() }, [open, load])
  usePolling(load, 10000, open && !terminal)

  const cancel = async () => {
    const { toast, refreshOrders } = useApp.getState()
    try { await api.cancel(order.id); toast('Order cancelled', 'success'); await load(); refreshOrders() }
    catch (e) { toast(e.message, 'error') }
  }

  return (
    <li className="overflow-hidden rounded-xl border border-line bg-surface">
      <button type="button" onClick={onToggle} aria-expanded={open} className="flex w-full items-center gap-3 p-3 text-left hover:bg-subtle">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{order.restaurant_name}</p>
          <p className="truncate text-[11px] text-ink-faint">{order.items.map((i) => `${i.quantity}× ${i.dish_name}`).join(', ')}</p>
        </div>
        <div className="flex flex-col items-end gap-1"><StatusPill status={status} /><span className="text-xs font-semibold">{inr(order.total)}</span></div>
        <ChevronDown className={cn('h-4 w-4 shrink-0 text-ink-faint transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-line px-4 py-3">
          {track ? <>
            {track.remaining_minutes ? <p className="text-xs text-ink-soft">Arriving in ~{track.remaining_minutes} min</p> : null}
            <Timeline history={track.history} status={track.status} />
            {track.cancellable && <Button variant="danger" size="sm" onClick={cancel}>Cancel order</Button>}
          </> : <p className="text-xs text-ink-faint">Loading…</p>}
        </div>
      )}
    </li>
  )
}

export default function OrdersPanel() {
  const orders = useApp((s) => s.orders)
  const focusId = useApp((s) => s.focusOrderId)
  const [open, setOpen] = useState(null)
  const active = orders.some((o) => !TERMINAL.includes(o.status))

  useEffect(() => { if (focusId) setOpen(focusId) }, [focusId])
  usePolling(() => useApp.getState().refreshOrders(), 15000, active)

  return (
    <div className="scroll-y min-h-0 flex-1 p-3">
      {orders.length === 0 ? (
        <div className="grid h-full min-h-40 place-items-center text-center text-sm text-ink-faint"><div><p className="text-3xl">🛵</p><p className="mt-1">No orders yet</p></div></div>
      ) : (
        <ul className="space-y-2">
          {orders.map((o) => <OrderRow key={o.id} order={o} open={open === o.id} onToggle={() => setOpen(open === o.id ? null : o.id)} />)}
        </ul>
      )}
    </div>
  )
}