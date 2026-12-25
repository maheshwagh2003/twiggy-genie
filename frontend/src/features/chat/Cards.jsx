import { useState } from 'react'
import { BadgeCheck, CircleX, Clock, Plus, ReceiptText } from 'lucide-react'
import { Button, Card, Pill, Rating, StatusPill, VegMark } from '@/components/ui'
import Timeline from '@/features/orders/Timeline'
import { useCountdown } from '@/lib/hooks'
import { inr } from '@/lib/utils'
import { useApp } from '@/store/app'

const EMOJI = { Biryani: '🍛', Chinese: '🥡', Desserts: '🍰', Healthy: '🥗', 'North Indian': '🍲', Seafood: '🦐', 'South Indian': '🥘', 'Street Food': '🌮' }

function Note({ children }) { return <p className="w-fit rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink-soft">{children}</p> }

export function RestaurantCards({ data }) {
  const send = useApp((s) => s.send)
  const streaming = useApp((s) => s.streaming)
  const list = data.restaurants || []
  if (!list.length) return <Note>No restaurants matched those filters.</Note>
  return (
    <div className="rise scroll-x -mx-1 flex gap-3 px-1 pb-1">
      {list.map((r) => (
        <Card key={r.id} className="flex w-[216px] shrink-0 flex-col p-3.5 sm:w-[240px]">
          <div className="flex items-start justify-between">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-subtle text-xl">{EMOJI[r.cuisine] || '🍴'}</div>
            <Rating value={r.rating} />
          </div>
          <h4 className="mt-2 truncate font-semibold">{r.name}</h4>
          <p className="truncate text-xs text-ink-soft">{r.cuisine} · {'₹'.repeat(r.price_band)} · {r.city}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Pill><Clock className="h-3 w-3" />{r.estimated_eta_minutes} min</Pill>
            <Pill tone="orange">from {inr(r.min_eligible_price)}</Pill>
          </div>
          <p className="mt-1.5 text-[11px] text-ink-faint">{r.eligible_dish_count} dishes fit your profile</p>
          <Button variant="secondary" size="sm" className="mt-3 w-full" disabled={streaming}
            onClick={() => send({ content: `Show me the menu of ${r.name} (${r.id})` })}>View menu</Button>
        </Card>
      ))}
    </div>
  )
}

export function MenuCard({ data }) {
  const addDish = useApp((s) => s.addDish)
  const [all, setAll] = useState(false)
  const dishes = data.dishes || []
  const shown = all ? dishes : dishes.slice(0, 6)
  return (
    <Card className="rise p-4">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <h4 className="truncate font-semibold">{data.restaurant.name}</h4>
        <span className="shrink-0 text-xs text-ink-faint">{dishes.length} dishes</span>
      </div>
      {data.hidden_unsuitable_count > 0 && <p className="mb-1 text-[11px] text-ink-faint">{data.hidden_unsuitable_count} hidden by your diet or allergies</p>}
      {!dishes.length && <p className="py-2 text-sm text-ink-soft">Nothing on this menu fits your profile.</p>}
      <ul className="divide-y divide-line">
        {shown.map((d) => {
          const blocked = d.suitable === false
          return (
            <li key={d.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><VegMark type={d.veg_type} /><span className="truncate text-sm font-medium">{d.name}</span></div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px] text-ink-faint">
                  <span className="font-semibold text-ink">{inr(d.price)}</span>
                  {d.spice_level > 0 && <span>Spice {d.spice_level}/5</span>}
                  <span>{d.prep_minutes} min</span>
                  {d.jain_friendly && <span className="text-ok">Jain</span>}
                  {d.allergens?.length > 0 && <span>contains {d.allergens.join(', ').replaceAll('_', ' ')}</span>}
                </div>
              </div>
              <Button variant="outline" size="sm" disabled={!d.available || blocked} onClick={() => addDish(d.id, d.name)}>
                {d.available ? <><Plus className="h-3.5 w-3.5" />ADD</> : 'Sold out'}
              </Button>
            </li>
          )
        })}
      </ul>
      {dishes.length > 6 && <Button variant="ghost" size="sm" className="mt-1 w-full" onClick={() => setAll(!all)}>{all ? 'Show less' : `Show all ${dishes.length}`}</Button>}
    </Card>
  )
}

export function PreviewCard({ part, pending }) {
  const d = part.data
  const send = useApp((s) => s.send)
  const streaming = useApp((s) => s.streaming)
  const left = useCountdown(d.confirmation_expires_at, pending)
  const expired = pending && left <= 0
  const mm = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  return (
    <Card className="rise p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold"><ReceiptText className="h-4 w-4 text-accent" />Order preview</div>
        <Pill tone={pending ? 'orange' : 'gray'}>{pending ? 'Awaiting confirmation' : 'Closed'}</Pill>
      </div>
      <p className="mt-1 text-sm text-ink-soft">{d.restaurant.name}</p>
      <ul className="mt-2 space-y-1 text-sm">
        {d.items.map((i) => (
          <li key={i.id || i.name} className="flex justify-between gap-3"><span className="truncate">{i.quantity} × {i.name}</span><span>{inr(i.line_total)}</span></li>
        ))}
      </ul>
      <div className="mt-3 space-y-1 border-t border-line pt-2 text-sm">
        <div className="flex justify-between text-ink-soft"><span>Subtotal</span><span>{inr(d.subtotal)}</span></div>
        <div className="flex justify-between text-ink-soft"><span>Delivery</span><span>{Number(d.delivery_fee) ? inr(d.delivery_fee) : 'Free'}</span></div>
        <div className="flex justify-between text-base font-bold"><span>Total</span><span>{inr(d.total)}</span></div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        <Pill><Clock className="h-3 w-3" />~{d.eta_minutes} min</Pill>
        {d.requires_high_value_confirmation && <Pill tone="red">Over ₹2,000: needs a second confirmation</Pill>}
      </div>
      {d.warnings?.map((w) => <p key={w} className="mt-2 text-xs text-ink-soft">{w}</p>)}
      {pending && (expired ? (
        <Button variant="secondary" className="mt-3 w-full" disabled={streaming} onClick={() => send({ content: 'Please preview my order again.' })}>Preview expired. Refresh it</Button>
      ) : (
        <>
          <Button className="mt-3 w-full" disabled={streaming} onClick={() => send({ action: 'confirm_order' })}>Confirm and place order · {inr(d.total)}</Button>
          <p className="mt-1.5 text-center text-[11px] text-ink-faint">Preview valid for {mm}</p>
        </>
      ))}
    </Card>
  )
}

export function OrderCard({ data }) {
  const focusOrder = useApp((s) => s.focusOrder)
  const cancelled = data.status === 'CANCELLED'
  const Icon = cancelled ? CircleX : BadgeCheck
  return (
    <Card className="rise p-4">
      <div className="flex items-center gap-3">
        <Icon className={cancelled ? 'h-6 w-6 shrink-0 text-danger' : 'h-6 w-6 shrink-0 text-ok'} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{cancelled ? 'Order cancelled' : 'Order placed'}</p>
          <p className="truncate text-xs text-ink-faint">#{String(data.id).slice(0, 8)} · {data.restaurant_name}</p>
        </div>
        <StatusPill status={data.status} />
      </div>
      <ul className="mt-3 space-y-0.5 text-sm text-ink-soft">
        {data.items.map((i) => <li key={i.dish_id} className="flex justify-between gap-3"><span className="truncate">{i.quantity} × {i.dish_name}</span><span>{inr(i.line_total)}</span></li>)}
      </ul>
      <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
        <span className="font-bold">{inr(data.total)}</span>
        {!cancelled && <Button variant="secondary" size="sm" onClick={() => focusOrder(data.id)}>Track order</Button>}
      </div>
    </Card>
  )
}

export function TrackCard({ data }) {
  return (
    <Card className="rise p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-semibold">{data.restaurant_name}</p>
          {data.remaining_minutes ? <p className="text-xs text-ink-soft">Arriving in ~{data.remaining_minutes} min</p> : null}
        </div>
        <StatusPill status={data.status} />
      </div>
      <Timeline history={data.history} status={data.status} />
    </Card>
  )
}

export function LiveTrackCard({ orderId }) {
  const t = useApp((s) => s.live[orderId])
  if (!t) return <Card className="p-4 text-sm text-ink-soft">Connecting to live tracking…</Card>
  const done = ['DELIVERED', 'CANCELLED'].includes(t.status)
  return (
    <Card className="rise p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 truncate font-semibold">
            {!done && <span className="h-2 w-2 shrink-0 rounded-full bg-ok" />}Live tracking · {t.restaurant_name}
          </p>
          {t.remaining_minutes ? <p className="text-xs text-ink-soft">Arriving in ~{t.remaining_minutes} min</p> : null}
        </div>
        <StatusPill status={t.status} />
      </div>
      <Timeline history={t.history} status={t.status} />
    </Card>
  )
}