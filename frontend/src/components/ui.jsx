import { memo } from 'react'
import { Sparkles, Star } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Card({ className, ...props }) {
  return <div className={cn('rounded-2xl border border-line bg-surface shadow-sm', className)} {...props} />
}

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-subtle',
  outline: 'border border-brand/40 bg-surface text-accent hover:bg-brand/10',
  ghost: 'text-ink-soft hover:bg-subtle',
  danger: 'border border-danger/30 text-danger hover:bg-danger/10',
}
const SIZES = {
  sm: 'h-9 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-11 gap-2 rounded-xl px-5 text-sm',
  icon: 'h-10 w-10 rounded-lg',
}

export function Button({ variant = 'primary', size = 'md', type = 'button', className, ...props }) {
  return (
    <button type={type}
      className={cn('inline-flex shrink-0 items-center justify-center font-semibold transition-colors',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        'disabled:cursor-not-allowed disabled:opacity-50', VARIANTS[variant], SIZES[size], className)}
      {...props} />
  )
}

const TONES = {
  gray: 'bg-subtle text-ink-soft',
  orange: 'bg-brand/10 text-accent',
  green: 'bg-ok/10 text-ok',
  red: 'bg-danger/10 text-danger',
}
export function Pill({ tone = 'gray', className, ...props }) {
  return <span className={cn('inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold', TONES[tone], className)} {...props} />
}

const STATUS = { PLACED: 'Placed', ACCEPTED: 'Accepted', PREPARING: 'Preparing', OUT_FOR_DELIVERY: 'On the way', DELIVERED: 'Delivered', CANCELLED: 'Cancelled' }
export function StatusPill({ status }) {
  const tone = status === 'DELIVERED' ? 'green' : status === 'CANCELLED' ? 'red' : 'orange'
  return <Pill tone={tone}>{STATUS[status] || status}</Pill>
}

export function Rating({ value }) {
  return (
    <span className="inline-flex items-center gap-0.5 rounded-md bg-leaf px-1.5 py-0.5 text-xs font-bold text-white">
      <Star className="h-3 w-3 fill-white" />{Number(value).toFixed(1)}
    </span>
  )
}

const VEG_COLOR = { veg: '#15803d', egg: '#ca8a04', nonveg: '#b42318' }
export function VegMark({ type }) {
  const c = VEG_COLOR[type] || VEG_COLOR.veg
  return (
    <span className="inline-grid h-[14px] w-[14px] shrink-0 place-items-center rounded-[3px] border-[1.5px]" style={{ borderColor: c }} title={type}>
      <span className="h-[7px] w-[7px] rounded-full" style={{ background: c }} />
    </span>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div role="radiogroup" className="flex gap-1 rounded-xl bg-subtle p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}
          className={cn('min-h-9 flex-1 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors',
            value === o.value ? 'bg-surface text-ink shadow-sm' : 'text-ink-soft hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Logo({ size = 32, text = true }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="grid shrink-0 place-items-center rounded-lg bg-brand text-white" style={{ width: size, height: size }}>
        <Sparkles style={{ width: size * 0.52, height: size * 0.52 }} />
      </div>
      {text && <span className="hidden truncate text-base font-bold tracking-tight min-[380px]:inline">Twiggy Genie</span>}
    </div>
  )
}

export function Dots() {
  return (
    <span className="inline-flex gap-1 py-1.5" aria-label="Thinking">
      {[0, 1, 2].map((i) => <span key={i} className="dot h-1.5 w-1.5 rounded-full bg-ink-faint" />)}
    </span>
  )
}

export const Rich = memo(function Rich({ text }) {
  const inline = (s) => s.split(/(\*\*[^*]+\*\*)/g).map((x, i) =>
    x.startsWith('**') && x.endsWith('**') && x.length > 4 ? <strong key={i}>{x.slice(2, -2)}</strong> : <span key={i}>{x}</span>)
  return (
    <div className="space-y-1.5 break-words">
      {text.split('\n').map((raw, i) => {
        const l = raw.replace(/^#{1,6}\s+/, '')
        if (!l.trim()) return null
        const m = l.match(/^\s*(?:[-*•]|\d+\.)\s+(.*)$/)
        return m
          ? <div key={i} className="flex gap-2"><span className="text-accent">•</span><span>{inline(m[1])}</span></div>
          : <p key={i}>{inline(l)}</p>
      })}
    </div>
  )
})