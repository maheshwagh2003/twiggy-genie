export const DIETS = [
  { value: 'veg', label: 'Veg' },
  { value: 'jain', label: 'Jain' },
  { value: 'eggetarian', label: 'Egg' },
  { value: 'nonveg', label: 'Non-veg' },
]
// From the dataset's sample intents; extend once your importer output shows the full vocabulary.
export const ALLERGENS = ['peanut', 'tree_nut', 'dairy', 'gluten', 'egg', 'soy', 'shellfish']
export const CITIES = ['Bengaluru', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune']

export const fromProfile = (p = {}) => ({
  diet: p.diet || 'veg',
  allergens: p.allergens || [],
  city: p.city || '',
  default_budget: p.default_budget ?? '',
})

export const toPayload = (d) => ({
  diet: d.diet,
  allergens: d.allergens,
  city: d.city || null,
  default_budget: d.default_budget === '' || d.default_budget == null ? null : Number(d.default_budget),
})