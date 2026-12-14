export type BackendStatus = 'live' | 'fallback' | 'off'

export interface Subscription {
  id: string
  merchant: string
  amount: number
  cadence: 'mo' | 'yr'
  status: 'active' | 'cancelling' | 'cancelled' | 'zombie'
  flag?: string
  logo: string
}

export interface Step {
  n: number
  thought: string
  action: string
  target?: string
  url?: string
  rule_fired?: string
  guard?: string
  span_id?: string
  ts: number | string
  ok: boolean
}

export interface Audit {
  status: string
  confirmation?: string
  verified: boolean
  vm_id?: string
  boot_ms?: number
  backend: 'smol' | 'subprocess'
  evidence?: string
  ts: number | string
}

export type RunStatus = 'queued' | 'running' | 'claimed_success' | 'auditing' | 'verified' | 'unverified' | 'failed'

export interface Run {
  id: string
  worker?: { backend: 'smol' | 'host'; vm_id?: string; boot_ms?: number }
  kind: 'cancel' | 'dispute'
  use_rules: boolean
  seed: number
  brand: string
  status: RunStatus
  claim?: string
  steps: Step[]
  viewer_url?: string
  session_id?: string
  trace_id?: string
  trace_url?: string
  audit?: Audit
  metrics: { steps: number; duration_s: number; tokens: number; cost_usd: number }
  started_at: number | string
  finished_at?: number | string
}

export interface Rule {
  id: string
  name: string
  trigger: string
  instruction: string
  source_run: string
  source_spans: string[]
  created_at: number | string
  hits: number
}

export interface Message {
  id: string
  from: 'agent' | 'user'
  text: string
  ts: number | string
  approval?: { kind: 'cancel' | 'dispute'; sub_id?: string; answered?: 'yes' | 'no' }
}

export interface EvalRow {
  run_id: string
  seed: number
  use_rules: boolean
  verified: boolean
  steps: number
  duration_s: number
  cost_usd: number
  rules_fired: number | string[]
}

export interface State {
  subscriptions: Subscription[]
  savings_per_year: number
  leaking_per_year: number
  rules: Rule[]
  runs: Run[]
  messages: Message[]
  portal: { seed: number; brand: string; status: string; public_url: string }
  bank: { charges: unknown[]; disputes: unknown[] }
  backends: Record<string, BackendStatus>
  current_run_id: string | null
  evals: EvalRow[]
}

export interface LogLine {
  id: number
  level: string
  text: string
  at: number
}
