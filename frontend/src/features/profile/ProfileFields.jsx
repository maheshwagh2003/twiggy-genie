import { Segmented } from '@/components/ui'
import { ALLERGENS, CITIES, DIETS } from '@/lib/profile'
import { cn } from '@/lib/utils'

function Field({ label, children }) {
  return <div><p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-faint">{label}</p>{children}</div>
}

export default function ProfileFields({ value, onChange }) {
  const set = (k, v) => onChange({ ...value, [k]: v })
  const toggle = (a) => set('allergens', value.allergens.includes(a) ? value.allergens.filter((x) => x !== a) : [...value.allergens, a])
  return (
    <div className="space-y-4">
      <Field label="Diet"><Segmented options={DIETS} value={value.diet} onChange={(v) => set('diet', v)} /></Field>
      <Field label="Allergies">
        <div className="flex flex-wrap gap-1.5">
          {ALLERGENS.map((a) => (
            <button key={a} type="button" aria-pressed={value.allergens.includes(a)} onClick={() => toggle(a)}
              className={cn('min-h-9 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors',
                value.allergens.includes(a) ? 'border-danger bg-danger text-white' : 'border-line bg-surface text-ink-soft hover:bg-subtle')}>
              {a.replace('_', ' ')}
            </button>
          ))}
        </div>
      </Field>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2">
        <Field label="City">
          <select className="field" value={value.city} onChange={(e) => set('city', e.target.value)}>
            <option value="">Select…</option>
            {CITIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </Field>
        <Field label="Budget (₹)">
          <input className="field" type="number" min="1" inputMode="numeric" placeholder="e.g. 500"
            value={value.default_budget} onChange={(e) => set('default_budget', e.target.value)} />
        </Field>
      </div>
      <Field label="Delivery address (optional)">
        <textarea className="field min-h-[72px] resize-none" maxLength={500} placeholder="Flat, street, area"
          value={value.address || ''} onChange={(e) => set('address', e.target.value)} />
      </Field>
    </div>
  )
}