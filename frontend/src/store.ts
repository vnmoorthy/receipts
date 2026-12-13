import { useCallback, useEffect, useReducer, useRef } from 'react'
import { api } from './api'
import type { Audit, LogLine, Message, Rule, Run, State, Step } from './types'

interface Store {
  state: State | null
  online: boolean
  sse: boolean
  logs: LogLine[]
  newRuleIds: string[]
  lastStartedRun: string | null
}

type Action =
  | { t: 'state'; s: State }
  | { t: 'online'; v: boolean }
  | { t: 'sse'; v: boolean }
  | { t: 'event'; type: string; data: any }
  | { t: 'log'; level: string; text: string }

let logSeq = 0

function upsert<T extends { id: string }>(arr: T[], item: T): T[] {
  const i = arr.findIndex((x) => x.id === item.id)
  if (i === -1) return [...arr, item]
  const next = arr.slice()
  next[i] = { ...arr[i], ...item }
  return next
}

function normRun(r: Run): Run {
  return { ...r, steps: r.steps ?? [], metrics: r.metrics ?? { steps: 0, duration_s: 0, tokens: 0, cost_usd: 0 } }
}

function normState(s: State): State {
  return {
    ...s,
    subscriptions: s.subscriptions ?? [],
    rules: s.rules ?? [],
    runs: (s.runs ?? []).map(normRun),
    messages: s.messages ?? [],
    evals: s.evals ?? [],
    backends: s.backends ?? {},
    portal: s.portal ?? { seed: 0, brand: '', status: '', public_url: '' },
    bank: s.bank ?? { charges: [], disputes: [] },
  }
}

function patchRun(s: State, id: string, fn: (r: Run) => Run): State {
  const i = s.runs.findIndex((r) => r.id === id)
  if (i === -1) return s
  const runs = s.runs.slice()
  runs[i] = fn(runs[i])
  return { ...s, runs }
}

function pushLog(logs: LogLine[], level: string, text: string): LogLine[] {
  return [...logs.slice(-49), { id: ++logSeq, level, text, at: Date.now() }]
}

function reducer(st: Store, a: Action): Store {
  switch (a.t) {
    case 'state':
      return { ...st, state: normState(a.s), online: true }
    case 'online':
      return { ...st, online: a.v }
    case 'sse':
      return { ...st, sse: a.v }
    case 'log':
      return { ...st, logs: pushLog(st.logs, a.level, a.text) }
    case 'event': {
      const { type, data } = a
      if (type === 'log') return { ...st, logs: pushLog(st.logs, data?.level ?? 'info', String(data?.text ?? '')) }
      if (type === 'state') return { ...st, state: normState(data as State), online: true }
      const s = st.state
      if (!s) return st
      switch (type) {
        case 'run_started':
        case 'run_updated': {
          const run = normRun(data as Run)
          const existing = s.runs.find((r) => r.id === run.id)
          // keep locally-accumulated steps if the update has fewer
          const merged = existing && existing.steps.length > run.steps.length ? { ...run, steps: existing.steps } : run
          const next = { ...s, runs: upsert(s.runs, merged) }
          if (type === 'run_started') next.current_run_id = run.id
          return { ...st, state: next, lastStartedRun: type === 'run_started' ? run.id : st.lastStartedRun }
        }
        case 'step': {
          const { run_id, step } = data as { run_id: string; step: Step }
          return {
            ...st,
            state: patchRun(s, run_id, (r) => {
              const steps = r.steps.some((x) => x.n === step.n)
                ? r.steps.map((x) => (x.n === step.n ? step : x))
                : [...r.steps, step]
              return { ...r, steps, metrics: { ...r.metrics, steps: Math.max(r.metrics.steps, steps.length) } }
            }),
          }
        }
        case 'audit_started': {
          const { run_id } = data as { run_id: string }
          return { ...st, state: patchRun(s, run_id, (r) => ({ ...r, status: r.audit ? r.status : 'auditing' })) }
        }
        case 'audit_result': {
          const { run_id, audit } = data as { run_id: string; audit: Audit }
          return {
            ...st,
            state: patchRun(s, run_id, (r) => ({
              ...r,
              audit,
              status: audit?.verified ? 'verified' : 'unverified',
            })),
          }
        }
        case 'rule_added': {
          const rule = data as Rule
          return {
            ...st,
            state: { ...s, rules: upsert(s.rules, { ...rule, source_spans: rule.source_spans ?? [] }) },
            newRuleIds: [...st.newRuleIds.slice(-20), rule.id],
          }
        }
        case 'rule_removed': {
          const { id } = data as { id: string }
          return { ...st, state: { ...s, rules: s.rules.filter((r) => r.id !== id) } }
        }
        case 'message':
          return { ...st, state: { ...s, messages: upsert(s.messages, data as Message) } }
        default:
          return st
      }
    }
  }
}

export function useReceipts() {
  const [store, dispatch] = useReducer(reducer, {
    state: null,
    online: true,
    sse: false,
    logs: [],
    newRuleIds: [],
    lastStartedRun: null,
  })
  const retryRef = useRef<number | undefined>(undefined)

  const refresh = useCallback(async () => {
    try {
      const s = await api.state()
      dispatch({ t: 'state', s })
      return true
    } catch {
      dispatch({ t: 'online', v: false })
      return false
    }
  }, [])

  // initial load + retry while offline
  useEffect(() => {
    let alive = true
    const loop = async () => {
      const ok = await refresh()
      if (!alive) return
      if (!ok) retryRef.current = window.setTimeout(loop, 2500)
    }
    loop()
    return () => {
      alive = false
      window.clearTimeout(retryRef.current)
    }
  }, [refresh])

  // SSE with reconnect
  useEffect(() => {
    let es: EventSource | null = null
    let timer: number | undefined
    let closed = false
    const connect = () => {
      if (closed) return
      es = new EventSource('/api/events')
      es.onopen = () => {
        dispatch({ t: 'sse', v: true })
        refresh()
      }
      es.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data)
          if (msg && typeof msg.type === 'string') dispatch({ t: 'event', type: msg.type, data: msg.data })
        } catch { /* ignore keepalives */ }
      }
      es.onerror = () => {
        dispatch({ t: 'sse', v: false })
        es?.close()
        es = null
        timer = window.setTimeout(connect, 1500)
      }
    }
    connect()
    return () => {
      closed = true
      es?.close()
      window.clearTimeout(timer)
    }
  }, [refresh])

  // Wrap an action: report errors to ticker and refresh state afterwards.
  const act = useCallback(
    async <T,>(label: string, fn: () => Promise<T>): Promise<T | undefined> => {
      try {
        const out = await fn()
        if (out && typeof out === 'object' && 'subscriptions' in (out as object)) {
          dispatch({ t: 'state', s: out as unknown as State })
        } else {
          refresh()
        }
        return out
      } catch (e) {
        dispatch({ t: 'log', level: 'error', text: `${label} failed — ${(e as Error).message}` })
        refresh()
        return undefined
      }
    },
    [refresh],
  )

  return { ...store, act, refresh }
}
