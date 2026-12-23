export const CART_TOOLS = ['add_to_cart', 'update_cart_item', 'remove_from_cart', 'clear_cart', 'view_cart']
const INVALIDATES_PREVIEW = ['add_to_cart', 'update_cart_item', 'remove_from_cart', 'clear_cart', 'place_order']

const parseJson = (s) => { try { return s ? JSON.parse(s) : {} } catch { return {} } }

/** The tool-call id of the preview that is still waiting for the user's confirmation (or null). */
export function pendingPreviewId(messages) {
  let id = null
  for (const m of messages) {
    for (const p of m.parts) {
      if (p.type !== 'tool' || p.status !== 'ok') continue
      if (p.name === 'preview_order') id = p.id
      else if (INVALIDATES_PREVIEW.includes(p.name)) id = null
    }
  }
  return id
}

/** Rebuild UI messages from GET /chat/sessions/{id}/messages (user / assistant+tool_calls / tool rows). */
export function rebuildMessages(rows) {
  const out = []
  let cur = null
  let queue = []
  for (const m of rows) {
    if (m.role === 'user') {
      cur = null; queue = []
      out.push({ id: m.id, role: 'user', parts: [{ type: 'text', text: m.content || '' }] })
    } else if (m.role === 'assistant') {
      if (!cur) { cur = { id: m.id, role: 'assistant', parts: [] }; out.push(cur) }
      if (m.content) cur.parts.push({ type: 'text', text: m.content })
      for (const c of m.tool_calls || []) {
        const p = { type: 'tool', id: c.id, name: c.name, args: parseJson(c.arguments), status: 'running' }
        cur.parts.push(p); queue.push(p)
      }
    } else if (m.role === 'tool') {
      const p = queue.shift()
      if (p) {
        const d = m.data || {}
        p.status = d.ok ? 'ok' : 'error'; p.summary = d.summary; p.error = d.error; p.data = d.payload
      }
    }
  }
  for (const m of out) for (const p of m.parts) if (p.type === 'tool' && p.status === 'running') p.status = 'error'
  return out
}