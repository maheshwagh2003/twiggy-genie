import { useEffect, useState } from 'react'
import { LogOut, X } from 'lucide-react'
import { Button } from '@/components/ui'
import { fromProfile, toPayload } from '@/lib/profile'
import { useApp } from '@/store/app'
import ProfileFields from './ProfileFields'

export default function ProfileSheet() {
  const open = useApp((s) => s.profileOpen)
  const profile = useApp((s) => s.profile)
  const [draft, setDraft] = useState(fromProfile(profile || {}))
  const [busy, setBusy] = useState(false)
  const close = () => useApp.getState().setProfileOpen(false)

  useEffect(() => { if (open && profile) setDraft(fromProfile(profile)) }, [open, profile])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') useApp.getState().setProfileOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  const save = async () => {
    setBusy(true)
    try {
      await useApp.getState().saveProfile(toPayload(draft))
      useApp.getState().toast('Preferences saved', 'success'); close()
    } catch (e) { useApp.getState().toast(e.message, 'error') } finally { setBusy(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center sm:p-4" onClick={close}>
      <div role="dialog" aria-modal="true" aria-label="Preferences" onClick={(e) => e.stopPropagation()}
        className="rise scroll-y max-h-[92dvh] w-full max-w-md rounded-t-2xl border border-line bg-surface p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Your preferences</h2>
          <Button variant="ghost" size="icon" onClick={close} aria-label="Close"><X className="h-5 w-5" /></Button>
        </div>
        <ProfileFields value={draft} onChange={setDraft} />
        <p className="mt-3 text-xs text-ink-faint">Diet and allergies are enforced by the server on every search, cart add and order.</p>
        <Button className="mt-5 w-full" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Save preferences'}</Button>
        <Button variant="secondary" className="mt-2 w-full" onClick={() => useApp.getState().logout()}><LogOut className="h-4 w-4" />Sign out</Button>
      </div>
    </div>
  )
}