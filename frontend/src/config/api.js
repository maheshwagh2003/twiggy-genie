// The ONLY place the backend URL is read. Change it through env vars, never in components.
const raw = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
export const API_BASE_URL = raw.replace(/\/+$/, '')
export const API_V1 = `${API_BASE_URL}/api/v1`
export const APP_ENV = import.meta.env.VITE_APP_ENV || 'local'