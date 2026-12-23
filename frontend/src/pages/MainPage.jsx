import { ReceiptText, ShoppingBag } from 'lucide-react'
import SidePanel from '@/components/SidePanel'
import CartPanel from '@/features/cart/CartPanel'
import ChatPanel from '@/features/chat/ChatPanel'
import OrdersPanel from '@/features/orders/OrdersPanel'
import ProfileCard from '@/features/profile/ProfileCard'
import ProfileSheet from '@/features/profile/ProfileSheet'
import { useApp } from '@/store/app'

const TERMINAL = ['DELIVERED', 'CANCELLED']
const setLeft = (v) => useApp.getState().setLeftOpen(v)
const setRight = (v) => useApp.getState().setRightOpen(v)

export default function MainPage() {
  const leftOpen = useApp((s) => s.leftOpen)
  const rightOpen = useApp((s) => s.rightOpen)
  const cartCount = useApp((s) => s.cart?.item_count || 0)
  const activeOrders = useApp((s) => s.orders.filter((o) => !TERMINAL.includes(o.status)).length)

  return (
    <div className="mx-auto flex h-dvh w-full max-w-[1760px] gap-3 overflow-hidden sm:p-3 lg:p-4">
      <SidePanel side="left" title="Orders" icon={ReceiptText} badge={activeOrders} open={leftOpen}
        onOpen={() => setLeft(true)} onClose={() => setLeft(false)} widthClass="lg:w-[290px] xl:w-[320px]">
        <ProfileCard />
        <OrdersPanel />
      </SidePanel>

      <main className="flex min-h-0 min-w-0 flex-1"><ChatPanel /></main>

      <SidePanel side="right" title="Cart" icon={ShoppingBag} badge={cartCount} open={rightOpen}
        onOpen={() => setRight(true)} onClose={() => setRight(false)} widthClass="lg:w-[330px] xl:w-[380px]">
        <CartPanel />
      </SidePanel>

      <ProfileSheet />
    </div>
  )
}