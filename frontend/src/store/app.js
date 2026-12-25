import { create } from 'zustand'
import { api, setLogoutHandler, tokens } from '@/services/api'
import { streamChat, streamEvents } from '@/services/sse'
import { CART_TOOLS, rebuildMessages } from '@/lib/chat'

const isDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches
const TERMINAL = ['DELIVERED', 'CANCELLED']

const initial = {
  booted: false, authed: false, profile: null, profileOpen: false,
  leftOpen: false, rightOpen: false,
  sessionId: null, messages: [], streaming: false,
  cart: null, orders: [], ordersLoaded: false, focusOrderId: null, live: {}, toasts: [],
}
let bootPromise = null
let toastSeq = 0
const watchers = new Map()
const stopWatchers = () => { watchers.forEach((c) => c.abort()); watchers.clear() }

const appendText = (m, delta) => {
  const parts = m.parts.slice()
  const last = parts[parts.length - 1]
  if (last?.type === 'text') parts[parts.length - 1] = { ...last, text: last.text + delta }
  else parts.push({ type: 'text', text: delta })
  return { ...m, parts }
}

export const useApp = create((set, get) => ({
  ...initial,

  toast(message, kind = 'info') {
    const id = ++toastSeq
    set((s) => ({ toasts: [...s.toasts, { id, message, kind }] }))
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 3500)
  },
  setProfileOpen: (profileOpen) => set({ profileOpen }),
  setLeftOpen: (leftOpen) => set({ leftOpen }),
  setRightOpen: (rightOpen) => set({ rightOpen }),
  focusOrder: (id) => set({ focusOrderId: id, leftOpen: true }),
  autoOpen(side) {
    if (isDesktop()) set(side === 'left' ? { leftOpen: true } : { rightOpen: true })
  },

  // ---------- session ----------
  boot() {
    if (bootPromise) return bootPromise
    bootPromise = (async () => {
      if (!tokens.get()) { set({ booted: true, authed: false }); return }
      try {
        const profile = await api.profile()
        set({ profile, authed: true })
        await Promise.all([get().refreshCart(), get().refreshOrders(), get().openLatestSession()])
      } catch (e) {
        if (e.status === 401) tokens.clear()
        else get().toast(e.message, 'error')
        set({ authed: false })
      } finally {
        set({ booted: true }); bootPromise = null
      }
    })()
    return bootPromise
  },
  async login(email, password) {
    tokens.set(await api.login({ email, password }))
    await get().boot()
    if (!get().authed) throw new Error('Could not start your session. Please try again.')
  },
  async signup(body) {
    tokens.set(await api.signup(body))
    await get().boot()
    if (!get().authed) throw new Error('Could not start your session. Please try again.')
  },
  async logout() {
    const t = tokens.get()
    stopWatchers()
    tokens.clear()
    set({ ...initial, booted: true })
    if (t?.refresh_token) api.logout(t.refresh_token).catch(() => {})
  },
  async saveProfile(payload) {
    set({ profile: await api.saveProfile(payload) })
  },

  // ---------- cart (every update goes through setCart so the panel auto-opens) ----------
  setCart(cart) {
    const before = get().cart?.item_count || 0
    set({ cart })
    if ((cart?.item_count || 0) > before) get().autoOpen('right')
  },
  async refreshCart() { try { get().setCart(await api.cart()) } catch { /* ignore */ } },
  async addDish(dishId, name) {
    try { get().setCart(await api.addToCart(dishId, 1)); get().toast(`Added ${name}`, 'success') }
    catch (e) { get().toast(e.message, 'error') }
  },
  async setQty(itemId, quantity) {
    try { get().setCart(await api.setQty(itemId, quantity)) } catch (e) { get().toast(e.message, 'error') }
  },
  async removeItem(itemId) {
    try { get().setCart(await api.removeItem(itemId)) } catch (e) { get().toast(e.message, 'error') }
  },
  async clearCart() {
    try { get().setCart(await api.clearCart()) } catch (e) { get().toast(e.message, 'error') }
  },

  // ---------- orders ----------
  async refreshOrders() {
    try {
      const before = get().ordersLoaded ? get().orders.length : null
      const orders = await api.orders()
      set({ orders, ordersLoaded: true })
      if (before !== null && orders.length > before) get().autoOpen('left')
    } catch { /* ignore */ }
  },
  /** G3: push live status into the chat. One chat card per order, fed by the server's SSE stream. */
  async watchOrder(orderId) {
    if (watchers.has(orderId)) return
    const ctl = new AbortController()
    watchers.set(orderId, ctl)
    set((s) => ({ messages: [...s.messages, { id: `live-${orderId}`, role: 'assistant', parts: [{ type: 'live', orderId }] }] }))
    let terminal = false
    try {
      for (let attempt = 0; attempt < 5 && !terminal && !ctl.signal.aborted; attempt++) {
        try {
          await streamEvents(`/orders/${orderId}/stream`, {}, (ev) => {
            if (ev.type !== 'status') return
            set((s) => ({ live: { ...s.live, [orderId]: ev } }))
            if (TERMINAL.includes(ev.status)) terminal = true
          }, ctl.signal)
        } catch (e) { if (e.name === 'AbortError') return }
        if (!terminal) await new Promise((r) => setTimeout(r, 3000))
      }
    } finally {
      watchers.delete(orderId)
      get().refreshOrders()
    }
  },

  // ---------- chat ----------
  async openLatestSession() {
    const sessions = await api.sessions()
    if (sessions.length) {
      const rows = await api.messages(sessions[0].id)
      set({ sessionId: sessions[0].id, messages: rebuildMessages(rows) })
    } else {
      await get().newChat()
    }
  },
  async newChat() {
    if (get().streaming) return
    const s = await api.createSession()
    set({ sessionId: s.id, messages: [] })
  },
  async send({ content = '', action = null } = {}) {
    const { sessionId, streaming } = get()
    if (!sessionId || streaming) return
    const text = action === 'confirm_order' ? 'Yes, please place the order.' : content.trim()
    if (!text) return
    const stamp = Date.now()
    const aid = `a-${stamp}`
    const patch = (fn) => set((s) => ({ messages: s.messages.map((m) => (m.id === aid ? fn(m) : m)) }))
    set((s) => ({
      streaming: true,
      messages: [...s.messages,
        { id: `u-${stamp}`, role: 'user', parts: [{ type: 'text', text }] },
        { id: aid, role: 'assistant', parts: [], pending: true }],
    }))

    // Batch streamed tokens: one React update per ~80ms instead of one per token.
    let buf = ''
    let timer = null
    const flush = () => {
      if (timer) { clearTimeout(timer); timer = null }
      if (!buf) return
      const d = buf; buf = ''
      patch((m) => appendText(m, d))
    }

    const onEvent = (ev) => {
      switch (ev.type) {
        case 'text':
          buf += ev.delta
          if (!timer) timer = setTimeout(flush, 80)
          break
        case 'tool_start':
          flush()
          patch((m) => ({ ...m, parts: [...m.parts, { type: 'tool', id: ev.id, name: ev.name, args: ev.args, status: 'running' }] }))
          break
        case 'tool_result':
          flush()
          patch((m) => ({
            ...m,
            parts: m.parts.map((p) => p.id === ev.id
              ? { ...p, status: ev.ok ? 'ok' : 'error', summary: ev.summary, error: ev.error, data: ev.data } : p),
          }))
          if (ev.ok && CART_TOOLS.includes(ev.name) && ev.data) get().setCart(ev.data)
          if (ev.ok && ev.name === 'place_order') {
            get().toast('Order placed', 'success'); get().refreshCart(); get().refreshOrders()
            if (ev.data?.id) get().watchOrder(ev.data.id)
          }
          if (ev.ok && ev.name === 'cancel_order') get().refreshOrders()
          break
        case 'error': flush(); patch((m) => ({ ...m, error: ev.message })); break
        default: break
      }
    }

    try {
      await streamChat(sessionId, action ? { action } : { content: text }, onEvent)
    } catch (e) {
      flush()
      const msg = e.code === 'llm_not_configured' ? 'The AI model is not configured on the server.' : e.message
      patch((m) => ({ ...m, error: msg || 'Something went wrong.' }))
    } finally {
      flush()
      patch((m) => ({ ...m, pending: false }))
      set({ streaming: false })
      get().refreshCart(); get().refreshOrders()
    }
  },
}))

setLogoutHandler(() => { stopWatchers(); useApp.setState({ ...initial, booted: true }) })