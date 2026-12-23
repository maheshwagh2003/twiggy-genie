import { Minus, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn, inr } from '@/lib/utils'
import { useApp } from '@/store/app'

export default function CartPanel() {
  const cart = useApp((s) => s.cart)
  const streaming = useApp((s) => s.streaming)
  const { setQty, removeItem, clearCart, send } = useApp.getState()
  const items = cart?.items || []
  const pct = cart?.budget ? Math.min(100, (Number(cart.total) / Number(cart.budget)) * 100) : 0

  if (items.length === 0) {
    return (
      <div className="grid min-h-48 flex-1 place-items-center p-6 text-center text-sm text-ink-faint">
        <div><p className="text-4xl">🛍️</p><p className="mt-1 font-medium text-ink-soft">Your cart is empty</p><p className="text-xs">Ask Genie to add something tasty</p></div>
      </div>
    )
  }

  return (
    <>
      <div className="flex shrink-0 items-center justify-between gap-2 px-4 pt-3 text-xs text-ink-soft">
        <span className="truncate">from <strong className="text-ink">{cart.restaurant?.name}</strong></span>
        <Button variant="ghost" size="sm" onClick={clearCart}>Clear</Button>
      </div>

      <ul className="scroll-y min-h-0 flex-1 divide-y divide-line px-4">
        {items.map((i) => (
          <li key={i.id} className="flex items-center gap-3 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{i.name}</p>
              <p className="text-xs text-ink-faint">{inr(i.unit_price)}</p>
            </div>
            <div className="flex items-center rounded-lg border border-line">
              <button type="button" className="grid h-9 w-9 place-items-center text-accent" aria-label={i.quantity > 1 ? 'Decrease quantity' : 'Remove item'}
                onClick={() => (i.quantity > 1 ? setQty(i.id, i.quantity - 1) : removeItem(i.id))}>
                {i.quantity > 1 ? <Minus className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              </button>
              <span className="w-6 text-center text-sm font-bold">{i.quantity}</span>
              <button type="button" className="grid h-9 w-9 place-items-center text-accent disabled:opacity-40" aria-label="Increase quantity"
                disabled={i.quantity >= 20} onClick={() => setQty(i.id, i.quantity + 1)}><Plus className="h-4 w-4" /></button>
            </div>
            <span className="w-16 text-right text-sm font-semibold">{inr(i.line_total)}</span>
          </li>
        ))}
      </ul>

      <footer className="shrink-0 space-y-2 border-t border-line px-4 pt-3" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
        {cart.warnings?.map((w) => <p key={w} className="text-xs text-danger">{w}</p>)}
        {cart.budget && (
          <div>
            <div className="h-1.5 overflow-hidden rounded-full bg-subtle">
              <div className={cn('h-full rounded-full transition-[width] duration-200', pct > 85 ? 'bg-danger' : 'bg-leaf')} style={{ width: `${pct}%` }} />
            </div>
            <p className="mt-1 text-[11px] text-ink-faint">{inr(cart.total)} of your {inr(cart.budget)} budget</p>
          </div>
        )}
        <div className="flex justify-between text-sm text-ink-soft"><span>Subtotal</span><span>{inr(cart.subtotal)}</span></div>
        <div className="flex justify-between text-sm text-ink-soft"><span>Delivery</span><span>{Number(cart.delivery_fee) ? inr(cart.delivery_fee) : 'Free'}</span></div>
        <div className="flex justify-between text-base font-bold"><span>Total</span><span>{inr(cart.total)}</span></div>
        <Button className="w-full" disabled={streaming} onClick={() => send({ content: 'Preview my order' })}>Review order · {inr(cart.total)}</Button>
      </footer>
    </>
  )
}