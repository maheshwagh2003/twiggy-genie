import { useEffect } from 'react'
import Toasts from '@/components/Toasts'
import { Logo } from '@/components/ui'
import AuthPage from '@/pages/AuthPage'
import MainPage from '@/pages/MainPage'
import { useApp } from '@/store/app'

export default function App() {
  const booted = useApp((s) => s.booted)
  const authed = useApp((s) => s.authed)
  useEffect(() => { useApp.getState().boot() }, [])

  return (
    <>
      {!booted ? (
        <div className="grid h-dvh place-items-center"><div className="animate-pulse"><Logo size={48} /></div></div>
      ) : authed ? <MainPage /> : <AuthPage />}
      <Toasts />
    </>
  )
}