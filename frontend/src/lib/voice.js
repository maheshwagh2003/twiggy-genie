import { useCallback, useEffect, useRef, useState } from 'react'

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null
export const voiceSupport = {
  input: !!SR,
  output: typeof window !== 'undefined' && 'speechSynthesis' in window,
}

const ERRORS = {
  'not-allowed': 'Microphone permission was denied.',
  'service-not-allowed': 'Microphone permission was denied.',
  'no-speech': "I didn't hear anything. Try again.",
  'audio-capture': 'No microphone found.',
  network: 'The speech service could not be reached.',
}

export function useSpeechInput({ lang, onInterim, onFinal }) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const rec = useRef(null)
  const cancelled = useRef(false)
  const cb = useRef({ onInterim, onFinal })
  useEffect(() => { cb.current = { onInterim, onFinal } })

  const start = useCallback(() => {
    if (!SR || rec.current) return
    cancelled.current = false
    const r = new SR()
    r.lang = lang
    r.interimResults = true
    r.continuous = false
    r.maxAlternatives = 1
    let finalText = ''
    r.onresult = (e) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalText += res[0].transcript
        else interim += res[0].transcript
      }
      cb.current.onInterim?.((finalText + interim).trim())
    }
    r.onerror = (e) => setError(ERRORS[e.error] || (e.error === 'aborted' ? '' : 'Speech recognition failed.'))
    r.onend = () => {
      rec.current = null
      setListening(false)
      const t = finalText.trim()
      if (t && !cancelled.current) cb.current.onFinal?.(t)
    }
    rec.current = r
    setError('')
    setListening(true)
    try { r.start() } catch { rec.current = null; setListening(false) }
  }, [lang])

  const stop = useCallback(() => rec.current?.stop(), [])
  useEffect(() => () => { cancelled.current = true; rec.current?.abort() }, [])
  return { listening, start, stop, error, supported: !!SR }
}

/** Markdown and symbols out, so the voice reads naturally. */
export function toSpeakable(t) {
  return t.replace(/\*\*/g, '').replace(/#+\s*/g, '').replace(/^\s*[-*•]\s+/gm, '')
    .replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, '$1 rupees').replace(/\s+/g, ' ').trim().slice(0, 600)
}

export function speak(text, lang) {
  if (!voiceSupport.output) return
  const synth = window.speechSynthesis
  synth.cancel()
  const clean = toSpeakable(text)
  if (!clean) return
  const u = new SpeechSynthesisUtterance(clean)
  u.lang = lang
  const voices = synth.getVoices()
  const v = voices.find((x) => x.lang === lang) || voices.find((x) => x.lang.startsWith(lang.slice(0, 2)))
  if (v) u.voice = v
  synth.speak(u)
}

export const stopSpeaking = () => { if (voiceSupport.output) window.speechSynthesis.cancel() }