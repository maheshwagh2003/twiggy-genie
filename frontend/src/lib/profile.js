export const DIETS = [
  { value: 'veg', label: 'Veg' },
  { value: 'jain', label: 'Jain' },
  { value: 'eggetarian', label: 'Egg' },
  { value: 'nonveg', label: 'Non-veg' },
]
// Replace with the vocabulary printed in section 0 if it differs.
export const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'egg', 'soy', 'shellfish']
export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune']

export const fromProfile = (p = {}) => ({
  diet: p.diet || 'veg',
  allergens: p.allergens || [],
  city: p.city || '',
  default_budget: p.default_budget ?? '',
  address: p.address || '',
})

export const toPayload = (d) => ({
  diet: d.diet,
  allergens: d.allergens,
  city: d.city || null,
  default_budget: d.default_budget === '' || d.default_budget == null ? null : Number(d.default_budget),
  address: d.address?.trim() || null,
})