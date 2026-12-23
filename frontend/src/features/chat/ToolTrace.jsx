import { BadgeCheck, Bike, CircleCheck, CircleX, LoaderCircle, ReceiptText, Search, ShoppingBag, Trash2, UtensilsCrossed, Wrench } from 'lucide-react'
import { cn } from '@/lib/utils'

const META = {
  search_restaurants: [Search, 'Searching restaurants'],
  get_menu: [UtensilsCrossed, 'Reading the menu'],
  add_to_cart: [ShoppingBag, 'Adding to cart'],
  update_cart_item: [ShoppingBag, 'Updating cart'],
  remove_from_cart: [ShoppingBag, 'Removing from cart'],
  clear_cart: [Trash2, 'Clearing cart'],
  view_cart: [ShoppingBag, 'Checking cart'],
  preview_order: [ReceiptText, 'Building order preview'],
  place_order: [BadgeCheck, 'Placing order'],
  track_order: [Bike, 'Tracking order'],
  cancel_order: [CircleX, 'Cancelling order'],
}

export default function ToolTrace({ parts }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {parts.map((p) => {
        const [Icon, label] = META[p.name] || [Wrench, p.name]
        const running = p.status === 'running'
        const failed = p.status === 'error'
        return (
          <span key={p.id} title={JSON.stringify(p.args)}
            className={cn('inline-flex max-w-full items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-medium', failed ? 'text-danger' : 'text-ink-soft')}>
            <Icon className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{running ? `${label}…` : p.summary || label}</span>
            {running ? <LoaderCircle className="h-3.5 w-3.5 shrink-0 animate-spin text-accent" />
              : failed ? <CircleX className="h-3.5 w-3.5 shrink-0" /> : <CircleCheck className="h-3.5 w-3.5 shrink-0 text-ok" />}
          </span>
        )
      })}
    </div>
  )
}