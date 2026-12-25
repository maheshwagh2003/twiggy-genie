import { useState } from 'react'
import { Button, Card, Logo, Segmented } from '@/components/ui'
import ProfileFields from '@/features/profile/ProfileFields'
import { toPayload } from '@/lib/profile'
import { useApp } from '@/store/app'

export default function AuthPage() {
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [prefs, setPrefs] = useState({ diet: 'veg', allergens: [], city: 'Bengaluru', default_budget: '', address: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const { login, signup } = useApp.getState()
      if (mode === 'login') await login(email.trim(), password)
      else await signup({ email: email.trim(), password, ...toPayload(prefs) })
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="grid min-h-dvh place-items-center p-4">
      <Card className="rise w-full max-w-md p-6 sm:p-8">
        <form onSubmit={submit} className="space-y-5">
          <div className="space-y-2 text-center">
            <div className="flex justify-center"><Logo size={44} text={false} /></div>
            <h1 className="text-xl font-bold tracking-tight">Twiggy Genie</h1>
            <p className="text-sm text-ink-soft">Order food by chatting. Your diet and allergies are always respected.</p>
          </div>

          <Segmented value={mode} onChange={setMode} options={[{ value: 'login', label: 'Log in' }, { value: 'signup', label: 'Sign up' }]} />

          <div className="space-y-3">
            <input className="field" type="email" placeholder="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="field" type="password" placeholder="Password (min 8 characters)" minLength={mode === 'signup' ? 8 : 1}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>

          {mode === 'signup' && <ProfileFields value={prefs} onChange={setPrefs} />}
          {error && <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2.5 text-sm text-danger">{error}</p>}
          <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</Button>
        </form>
      </Card>
    </div>
  )
}