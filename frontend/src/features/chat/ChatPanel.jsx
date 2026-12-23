import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ChevronRight, Plus, ReceiptText, ShoppingBag, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Button, Logo } from '@/components/ui'
import { pendingPreviewId } from '@/lib/chat'
import { inr } from '@/lib/utils'
import { useApp } from '@/store/app'
import MessageView from './MessageView'

export default function ChatPanel() {
  const messages = useApp((s) => s.messages)
  const streaming = useApp((s) => s.streaming)
  const profile = useApp((s) => s.profile)
  const cartCount = useApp((s) => s.cart?.item_count || 0)
  const cartTotal = useApp((s) => s.cart?.total || 0)
  const rightOpen = useApp((s) => s.rightOpen)
  const hasActiveOrder = useApp((s) => s.orders.some((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)))
  const [text, setText] = useState('')
  const listRef = useRef(null)
  const taRef = useRef(null)
  const stick = useRef(true)
  const pendingId = useMemo(() => pendingPreviewId(messages), [messages])

  // Follow the stream only while the user is near the bottom (so they can scroll up and read).
  useEffect(() => {
    const el = listRef.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages])
  const onScroll = () => {
    const el = listRef.current
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140
  }

  const ask = (content) => { stick.current = true; useApp.getState().send({ content }) }
  const submit = () => {
    if (!text.trim() || streaming) return
    ask(text); setText('')
    if (taRef.current) taRef.current.style.height = 'auto'
  }
  const grow = (e) => { e.target.style.height = 'auto'; e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px` }

  const city = profile?.city || 'my city'
  const prompts = [
    `Suggest good restaurants in ${city} under ₹500`,
    'Something spicy under ₹300 that arrives in 30 minutes',
    "What's in my cart?",
    'Track my order',
  ]

  return (
    <section className="flex h-full w-full min-w-0 flex-col overflow-hidden bg-canvas sm:rounded-2xl sm:border sm:border-line sm:shadow-sm">
      <header className="flex shrink-0 items-center gap-1.5 border-b border-line bg-surface px-2.5 py-2 sm:px-4">
        <Button variant="ghost" size="icon" className="relative lg:hidden" aria-label="Open orders" onClick={() => useApp.getState().setLeftOpen(true)}>
          <ReceiptText className="h-5 w-5" />
          {hasActiveOrder && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-brand" />}
        </Button>
        <div className="min-w-0 flex-1 px-1"><Logo /></div>
        <Button variant="ghost" size="icon" aria-label="Preferences" onClick={() => useApp.getState().setProfileOpen(true)}><SlidersHorizontal className="h-5 w-5" /></Button>
        <Button variant="secondary" size="sm" className="h-10" disabled={streaming} onClick={() => useApp.getState().newChat()} aria-label="New chat">
          <Plus className="h-4 w-4" /><span className="hidden sm:inline">New chat</span>
        </Button>
        <Button variant="ghost" size="icon" className="relative lg:hidden" aria-label="Open cart" onClick={() => useApp.getState().setRightOpen(true)}>
          <ShoppingBag className="h-5 w-5" />
          {cartCount > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">{cartCount}</span>}
        </Button>
      </header>

      <div ref={listRef} onScroll={onScroll} className="scroll-y min-h-0 flex-1 px-3 py-4 sm:px-6">
        {messages.length === 0 ? (
          <div className="rise mx-auto flex min-h-full max-w-lg flex-col items-center justify-center py-6 text-center">
            <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-brand text-white"><Sparkles className="h-7 w-7" /></div>
            <h2 className="text-xl font-bold tracking-tight sm:text-2xl">What are you craving?</h2>
            <p className="mt-2 text-sm text-ink-soft">I search, filter by your diet and allergies, build your cart, and place the order only after you confirm.</p>
            <div className="mt-6 grid w-full gap-2 sm:grid-cols-2">
              {prompts.map((p) => (
                <button key={p} type="button" onClick={() => ask(p)} disabled={streaming}
                  className="rounded-xl border border-line bg-surface px-4 py-3 text-left text-sm font-medium transition-colors hover:bg-subtle">
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-4">
            {messages.map((m) => <MessageView key={m.id} message={m} pendingId={pendingId} />)}
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-line bg-surface px-3 pt-3 sm:px-5"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        {cartCount > 0 && !rightOpen && (
          <button type="button" onClick={() => useApp.getState().setRightOpen(true)}
            className="mx-auto mb-2 flex w-full max-w-3xl items-center justify-between rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-hover lg:hidden">
            <span>{cartCount} item{cartCount > 1 ? 's' : ''} · {inr(cartTotal)}</span>
            <span className="flex items-center gap-1">View cart<ChevronRight className="h-4 w-4" /></span>
          </button>
        )}
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-line bg-canvas p-1.5 pl-3 focus-within:border-brand">
          <textarea ref={taRef} rows={1} value={text} placeholder="Ask Genie to find, add or order…" aria-label="Message"
            onChange={(e) => { setText(e.target.value); grow(e) }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }}
            className="max-h-36 min-h-[40px] flex-1 resize-none self-center bg-transparent py-2 text-base outline-none placeholder:text-ink-faint" />
          <Button size="icon" className="h-10 w-10 shrink-0" onClick={submit} disabled={streaming || !text.trim()} aria-label="Send"><ArrowUp className="h-5 w-5" /></Button>
        </div>
      </div>
    </section>
  )
}