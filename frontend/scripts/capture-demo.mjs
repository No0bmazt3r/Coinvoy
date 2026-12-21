// Records every screen's API answers for each demo persona into src/demo/<persona>.json,
// so a VITE_STATIC_DEMO=1 build runs with no backend. Needs the API running: `pnpm dev`, then
//   node scripts/capture-demo.mjs [http://localhost:8000]
import { mkdirSync, writeFileSync } from 'node:fs'

const API = process.argv[2] ?? 'http://localhost:8000'
const PERSONAS = ['faiz', 'lina', 'siti', 'ravi', 'mei']
const FIXED = ['/api/auth/me', '/api/meta', '/api/home', '/api/pots', '/api/pots/penampan/history', '/api/pots/suggestions', '/api/streak', '/api/leave', '/api/caruman', '/api/weeks', '/api/penyata', '/api/tanya/messages', '/api/celik', '/api/bills', '/api/jurang', '/api/doc-codes', '/api/tax-years', '/api/push']

mkdirSync(new URL('../src/demo/', import.meta.url), { recursive: true })
for (const persona of PERSONAS) {
  const login = await fetch(`${API}/api/auth/demo?persona=${persona}`, { method: 'POST' })
  if (!login.ok) throw new Error(`demo login ${persona}: ${login.status}`)
  const cookie = login.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
  const out = {}
  const get = async (path) => {
    const res = await fetch(API + path, { headers: { cookie } })
    if (res.ok) out[path] = await res.json()
    else console.warn(`  skip ${path}: ${res.status}`)
    return out[path]
  }
  for (const p of FIXED) await get(p)
  for (const w of out['/api/weeks']?.weeks ?? []) {
    await get(`/api/payslip/${w.weekStart}`)
    await get(`/api/expenses?week=${w.weekStart}`)
  }
  for (const y of out['/api/tax-years']?.years ?? []) await get(`/api/tax-year/${y.year}`)
  writeFileSync(new URL(`../src/demo/${persona}.json`, import.meta.url), JSON.stringify(out))
  console.log(`${persona}: ${Object.keys(out).length} responses`)
}
