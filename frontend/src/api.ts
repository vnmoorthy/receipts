import type { State } from './types'

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`
    try {
      const j = await res.json()
      if (j?.detail) detail = typeof j.detail === 'string' ? j.detail : JSON.stringify(j.detail)
    } catch { /* ignore */ }
    throw new Error(`${method} ${path}: ${detail}`)
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : null) as T
}

export type AdversarySpec = {
  pattern_name?: string
  brand?: string
  labels?: { decoy?: string; real_link?: string; [k: string]: string | undefined }
  fine_print?: string
  why_it_might_work?: string
}

export const api = {
  state: () => req<State>('GET', '/api/state'),
  cancelRequest: (sub_id: string) => req('POST', '/api/cancel/request', { sub_id }),
  approve: (message_id: string, answer: 'yes' | 'no') => req('POST', '/api/approve', { message_id, answer }),
  run: (use_rules: boolean) => req('POST', '/api/run', { use_rules }),
  learn: (run_id: string) => req('POST', '/api/learn', { run_id }),
  deleteRule: (id: string) => req('DELETE', `/api/rules/${encodeURIComponent(id)}`),
  seed: (seed: number) => req<State>('POST', '/api/seed', { seed }),
  reset: (hard = false) => req<State>('POST', '/api/reset', { hard }),
  chargeAgain: () => req('POST', '/api/charge-again'),
  adversary: () => req<{ spec: AdversarySpec; state: State }>('POST', '/api/adversary'),
}
