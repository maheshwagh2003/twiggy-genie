import { authFetch, parseError } from './api'

/** Read an SSE response with fetch (EventSource can't send an Authorization header). */
export async function streamEvents(path, { method = 'GET', body } = {}, onEvent, signal) {
  const res = await authFetch(path, {
    method, signal, headers: { Accept: 'text/event-stream' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw await parseError(res)
  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buf = ''
  for (;;) {
    const { value, done } = await reader.read()
    if (done) break
    buf += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n')
    let i
    while ((i = buf.indexOf('\n\n')) !== -1) {
      const block = buf.slice(0, i)
      buf = buf.slice(i + 2)
      const data = block.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).join('\n')
      if (data) { try { onEvent(JSON.parse(data)) } catch { /* ignore malformed event */ } }
    }
  }
}

export const streamChat = (sessionId, body, onEvent, signal) =>
  streamEvents(`/chat/sessions/${sessionId}/messages`, { method: 'POST', body }, onEvent, signal)