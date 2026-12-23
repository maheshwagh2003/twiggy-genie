import { useEffect } from 'react'
import { PanelLeftClose, PanelRightClose, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export default function SidePanel({ side, open, onOpen, onClose, title, icon: Icon, badge = 0, widthClass, children }) {
  const left = side === 'left'
  const Collapse = left ? PanelLeftClose : PanelRightClose

  useEffect(() => {
    if (!open) return
    const onKey = (e) => {
      if (e.key === 'Escape' && window.matchMedia('(max-width: 1023px)').matches) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/40 lg:hidden" onClick={onClose} aria-hidden="true" />}

      <aside aria-label={title} inert={!open}
        className={cn(
          'fixed inset-y-0 z-40 flex w-[min(92vw,400px)] flex-col overflow-hidden bg-surface shadow-2xl transition-transform duration-200 ease-out',
          left ? 'left-0 border-r border-line' : 'right-0 border-l border-line',
          open ? 'translate-x-0' : left ? '-translate-x-full' : 'translate-x-full',
          'lg:static lg:z-auto lg:min-h-0 lg:translate-x-0 lg:rounded-2xl lg:border lg:shadow-sm lg:transition-none',
          open ? widthClass : 'lg:hidden')}>
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <h2 className="flex items-center gap-2 text-sm font-semibold">
            <Icon className="h-4 w-4 text-accent" />{title}
            {badge > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">{badge}</span>}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label={`Close ${title}`}>
            <X className="h-5 w-5 lg:hidden" /><Collapse className="hidden h-5 w-5 lg:block" />
          </Button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </aside>

      {!open && (
        <button type="button" onClick={onOpen} aria-label={`Open ${title}`}
          className="hidden w-12 shrink-0 flex-col items-center gap-3 rounded-2xl border border-line bg-surface py-4 text-ink-soft shadow-sm hover:bg-subtle lg:flex">
          <Icon className="h-5 w-5" />
          {badge > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">{badge}</span>}
          <span className="text-xs font-semibold [writing-mode:vertical-rl]">{title}</span>
        </button>
      )}
    </>
  )
}