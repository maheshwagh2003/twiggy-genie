import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, ChevronRight, Mic, Plus, ReceiptText, ShoppingBag, SlidersHorizontal, Sparkles, Square, Volume2, VolumeX } from 'lucide-react'
import { Button, Logo } from '@/components/ui'
import { pendingPreviewId } from '@/lib/chat'
import { speak, stopSpeaking, useSpeechInput, voiceSupport } from '@/lib/voice'
import { cn, inr } from '@/lib/utils'
import { useApp } from '@/store/app'
import MessageView from './MessageView'

const load = (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } }
const save = (k, v) => { try { localStorage.setItem(k, v) } catch { /* ignore */ } }

export default function ChatPanel() {
  const messages = useApp((s) => s.messages)
  const streaming = useApp((s) => s.streaming)
  const profile = useApp((s) => s.profile)
  const cartCount = useApp((s) => s.cart?.item_count || 0)
  const cartTotal = useApp((s) => s.cart?.total || 0)
  const rightOpen = useApp((s) => s.rightOpen)
  const hasActiveOrder = useApp((s) => s.orders.some((o) => !['DELIVERED', 'CANCELLED'].includes(o.status)))
  const [text, setText] = useState('')
  const [lang, setLang] = useState(() => load('twiggy.voiceLang', 'en-IN'))
  const [speakReplies, setSpeakReplies] = useState(() => load('twiggy.speak', 'false') === 'true')
  const listRef = useRef(null)
  const taRef = useRef(null)
  const stick = useRef(true)
  const wasStreaming = useRef(false)
  const pendingId = useMemo(() => pendingPreviewId(messages), [messages])

  useEffect(() => {
    const el = listRef.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages])
  const onScroll = () => {
    const el = listRef.current
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140
  }

  const ask = (content) => { stick.current = true; stopSpeaking(); useApp.getState().send({ content }) }
  const submit = () => {
    if (!text.trim() || streaming) return
    ask(text); setText('')
    if (taRef.current) taRef.current.style.height = 'auto'
  }
  const grow = (e) => { e.target.style.height = 'auto'; e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px` }

  // ---- voice ----
  const mic = useSpeechInput({ lang, onInterim: setText, onFinal: (t) => { ask(t); setText('') } })
  const toggleMic = () => { if (mic.listening) mic.stop(); else { stopSpeaking(); mic.start() } }
  const toggleLang = () => { const n = lang === 'en-IN' ? 'hi-IN' : 'en-IN'; setLang(n); save('twiggy.voiceLang', n) }
  const toggleSpeak = () => { const n = !speakReplies; setSpeakReplies(n); save('twiggy.speak', String(n)); if (!n) stopSpeaking() }

  useEffect(() => {  // read the finished reply aloud
    if (wasStreaming.current && !streaming && speakReplies) {
      const m = [...useApp.getState().messages].reverse()
        .find((x) => x.role === 'assistant' && !x.parts.some((p) => p.type === 'live'))
      const t = m?.parts.filter((p) => p.type === 'text').map((p) => p.text).join(' ')
      if (t) speak(t, lang)
    }
    wasStreaming.current = streaming
  }, [streaming]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stopSpeaking, [])

  const city = profile?.city || 'my city'
  const prompts = [
    `Suggest good restaurants in ${city} under ₹500`,
    'Something spicy under ₹300 that arrives in 30 minutes',
    "What's in my cart?",
    'Track my order',
  ]
  const showVoiceBar = mic.supported || voiceSupport.output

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
            <p className="mt-2 text-sm text-ink-soft">Type or speak, in English, Hindi or Hinglish. I filter by your diet and allergies and place the order only after you confirm.</p>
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

      <div className="shrink-0 border-t border-line bg-surface px-3 pt-3 sm:px-5" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        {cartCount > 0 && !rightOpen && (
          <button type="button" onClick={() => useApp.getState().setRightOpen(true)}
            className="mx-auto mb-2 flex w-full max-w-3xl items-center justify-between rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-white hover:bg-brand-hover lg:hidden">
            <span>{cartCount} item{cartCount > 1 ? 's' : ''} · {inr(cartTotal)}</span>
            <span className="flex items-center gap-1">View cart<ChevronRight className="h-4 w-4" /></span>
          </button>
        )}
        {showVoiceBar && (
          <div className="mx-auto mb-2 flex max-w-3xl items-center justify-between gap-2 text-xs">
            <span className={cn('truncate', mic.error ? 'text-danger' : 'text-ink-faint')} role="status">
              {mic.error || (mic.listening ? 'Listening… speak now' : mic.supported ? 'Tap the mic to speak' : '')}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {mic.supported && (
                <button type="button" onClick={toggleLang} aria-label={`Voice language ${lang}`}
                  className="h-8 rounded-lg border border-line bg-surface px-2.5 font-semibold text-ink-soft hover:bg-subtle">
                  {lang === 'en-IN' ? 'EN' : 'हिं'}
                </button>
              )}
              {voiceSupport.output && (
                <button type="button" onClick={toggleSpeak} aria-pressed={speakReplies} aria-label="Read replies aloud"
                  className={cn('grid h-8 w-8 place-items-center rounded-lg border', speakReplies ? 'border-brand bg-brand/10 text-accent' : 'border-line bg-surface text-ink-soft hover:bg-subtle')}>
                  {speakReplies ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
              )}
            </div>
          </div>
        )}
        <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-line bg-canvas p-1.5 pl-3 focus-within:border-brand">
          <textarea ref={taRef} rows={1} value={text} placeholder={mic.listening ? 'Listening…' : 'Ask Genie to find, add or order…'} aria-label="Message"
            onChange={(e) => { setText(e.target.value); grow(e) }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit() } }}
            className="max-h-36 min-h-[40px] flex-1 resize-none self-center bg-transparent py-2 text-base outline-none placeholder:text-ink-faint" />
          {mic.supported && (
            <Button variant={mic.listening ? 'primary' : 'ghost'} size="icon" className={cn('h-10 w-10 shrink-0', mic.listening && 'animate-pulse')}
              onClick={toggleMic} disabled={streaming} aria-pressed={mic.listening} aria-label={mic.listening ? 'Stop listening' : 'Speak'}>
              {mic.listening ? <Square className="h-4 w-4 fill-current" /> : <Mic className="h-5 w-5" />}
            </Button>
          )}
          <Button size="icon" className="h-10 w-10 shrink-0" onClick={submit} disabled={streaming || !text.trim()} aria-label="Send"><ArrowUp className="h-5 w-5" /></Button>
        </div>
      </div>
    </section>
  )
}