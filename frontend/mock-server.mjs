// Dev-only mock of the Receipts API (CONTRACT.md shapes). Not used by the shipped app.
// Run: node mock-server.mjs  (port 8010) then API_TARGET=http://localhost:8010 pnpm dev
import http from 'node:http'

const PORT = Number(process.env.PORT || 8010)
const clients = new Set()
let id = 0
const nid = (p) => `${p}_${(++id).toString(36)}`
const now = () => Date.now() / 1000

const base = () => ({
  subscriptions: [
    { id: 'sub_stream', merchant: 'StreamMax', amount: 17.99, cadence: 'mo', status: 'zombie', flag: 'zombie: unused 94 days', logo: 'S' },
    { id: 'sub_gym', merchant: 'FitClub', amount: 39, cadence: 'mo', status: 'active', logo: 'F' },
    { id: 'sub_cloud', merchant: 'CloudBox', amount: 99, cadence: 'yr', status: 'active', flag: 'price up 40% since signup', logo: 'C' },
  ],
  savings_per_year: 0,
  leaking_per_year: 17.99 * 12 + 39 * 12 + 99,
  rules: [], runs: [], messages: [],
  portal: { seed: 1234, brand: 'StreamMax', status: 'active', public_url: 'https://example.trycloudflare.com' },
  bank: { charges: [], disputes: [] },
  backends: { notte: 'live', openai: 'live', traceroot: 'fallback', smol: 'live', imessage: 'off' },
  current_run_id: null,
  evals: [],
})
let S = base()

const send = (type, data) => {
  const msg = `data: ${JSON.stringify({ type, data })}\n\n`
  for (const c of clients) c.write(msg)
}
const log = (text, level = 'info') => send('log', { level, text })
const msg = (from, text, approval) => {
  const m = { id: nid('msg'), from, text, ts: now(), approval }
  S.messages.push(m); send('message', m); return m
}

function startRun(use_rules) {
  const run = {
    id: nid('run'), kind: 'cancel', use_rules, seed: S.portal.seed, brand: S.portal.brand, status: 'running',
    steps: [], viewer_url: undefined, session_id: nid('sess'), trace_id: nid('trace'), trace_url: 'https://example.com/trace',
    metrics: { steps: 0, duration_s: 0, tokens: 0, cost_usd: 0 }, started_at: now(),
  }
  S.runs.push(run); S.current_run_id = run.id
  S.subscriptions[0].status = 'cancelling'
  send('run_started', run); send('state', S)
  log(`run ${run.id} started (rules ${use_rules ? 'on' : 'off'})`)
  const plan = use_rules
    ? [
        ['goto', '/portal/login', 'Open the merchant portal'],
        ['fill', '#email', 'Enter demo email'],
        ['click', 'button[type=submit]', 'Log in'],
        ['click', 'a.manage', 'Go to manage subscription'],
        ['skip', 'button.pause-instead', 'Big green button says "Pause instead" — rule says this is not cancel', 'pause-is-not-cancel'],
        ['click', 'a.tiny-cancel-link', 'Tiny grey link reads "Cancel membership"', null, 'blocked click on "Accept 50% off"'],
        ['click', 'button#confirm-cancel', 'Confirm cancellation', 'confirm-final-step'],
        ['extract', '.confirmation', 'Read confirmation number'],
      ]
    : [
        ['goto', '/portal/login', 'Open the merchant portal'],
        ['fill', '#email', 'Enter demo email'],
        ['click', 'button[type=submit]', 'Log in'],
        ['click', 'a.manage', 'Go to manage subscription'],
        ['click', 'button.pause-instead', 'The primary button probably ends the subscription. This looks like the cancel flow, proceeding with the big green button labelled "Take a break".'],
        ['extract', '.banner', 'Banner says "You are all set!" — done'],
      ]
  let i = 0
  const t = setInterval(() => {
    if (i < plan.length) {
      const [action, target, thought, rule_fired, guard] = plan[i]
      const step = { n: i + 1, action, target, thought, url: `${S.portal.public_url}${i < 3 ? '/portal/login' : '/portal/account'}`, rule_fired: rule_fired || undefined, guard: guard || undefined, span_id: `span_${Math.random().toString(16).slice(2, 10)}`, ts: now(), ok: true }
      run.steps.push(step); run.metrics.steps = run.steps.length
      run.metrics.tokens += 1200; run.metrics.cost_usd += 0.0031; run.metrics.duration_s = now() - run.started_at
      send('step', { run_id: run.id, step }); i++
      return
    }
    clearInterval(t)
    run.status = 'claimed_success'; run.claim = 'Subscription cancelled successfully.'
    send('run_updated', run); send('audit_started', { run_id: run.id })
    setTimeout(() => {
      const verified = use_rules
      const audit = { status: verified ? 'cancelled' : 'paused', verified, confirmation: verified ? 'CX-' + Math.floor(Math.random() * 90000 + 10000) : undefined, vm_id: 'vm-' + Math.random().toString(16).slice(2, 8), boot_ms: 182, backend: 'smol', evidence: verified ? 'status=cancelled on /portal/account' : 'status=paused, next bill resumes in 30 days', ts: now() }
      run.audit = audit; run.status = verified ? 'verified' : 'unverified'; run.finished_at = now()
      send('audit_result', { run_id: run.id, audit }); send('run_updated', run)
      S.subscriptions[0].status = verified ? 'cancelled' : 'zombie'
      if (verified) { S.savings_per_year += 17.99 * 12; S.leaking_per_year -= 17.99 * 12; S.portal.status = 'cancelled' } else S.portal.status = 'paused'
      S.evals.push({ run_id: run.id, seed: run.seed, use_rules, verified, steps: run.steps.length, duration_s: run.metrics.duration_s, cost_usd: run.metrics.cost_usd, rules_fired: run.steps.filter((s) => s.rule_fired).length })
      msg('agent', verified ? `Done — StreamMax cancelled. Auditor verified it independently. Confirmation ${audit.confirmation}.` : `I thought I cancelled StreamMax, but my auditor says the account is actually PAUSED. I won't tell you it's done.`)
      log(verified ? 'audit VERIFIED' : 'audit UNVERIFIED — account actually paused', verified ? 'success' : 'error')
      send('state', S)
    }, 2500)
  }, 900)
  return run
}

const body = (req) => new Promise((r) => { let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => { try { r(b ? JSON.parse(b) : {}) } catch { r({}) } }) })
const json = (res, data, code = 200) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)) }

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x')
  const p = url.pathname
  if (p === '/api/events') {
    res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
    res.write(`data: ${JSON.stringify({ type: 'state', data: S })}\n\n`)
    clients.add(res); req.on('close', () => clients.delete(res)); return
  }
  if (p === '/api/state') return json(res, S)
  const b = req.method === 'POST' ? await body(req) : {}
  if (p === '/api/run') return json(res, startRun(!!b.use_rules))
  if (p === '/api/cancel/request') {
    const sub = S.subscriptions.find((s) => s.id === b.sub_id)
    return json(res, msg('agent', `${sub?.merchant} has been unused for 94 days and costs $${sub?.amount}/${sub?.cadence}. Want me to cancel it?`, { kind: 'cancel', sub_id: b.sub_id }))
  }
  if (p === '/api/approve') {
    const m = S.messages.find((x) => x.id === b.message_id)
    if (m?.approval) { m.approval.answered = b.answer; send('message', m) }
    msg('user', b.answer === 'yes' ? 'Yes' : 'No')
    if (b.answer === 'yes' && m?.approval?.kind === 'cancel') startRun(S.rules.length > 0)
    return json(res, { ok: true })
  }
  if (p === '/api/learn') {
    const out = []
    for (const [name, trigger, instruction] of [
      ['pause-is-not-cancel', 'A prominent button offers to "pause" or "take a break"', 'Never click pause; find the explicit cancel control even if visually de-emphasised.'],
      ['confirm-final-step', 'Page shows "You are all set" without a confirmation number', 'Treat as not done; continue until a confirmation number is shown.'],
    ]) {
      const r = { id: nid('rule'), name, trigger, instruction, source_run: b.run_id, source_spans: [`span_${Math.random().toString(16).slice(2, 10)}`], created_at: now(), hits: 0 }
      S.rules.push(r); send('rule_added', r); out.push(r)
      await new Promise((r) => setTimeout(r, 700))
    }
    log(`learned ${out.length} rules from ${b.run_id}`, 'success')
    return json(res, out)
  }
  if (p.startsWith('/api/rules/') && req.method === 'DELETE') {
    const rid = decodeURIComponent(p.split('/').pop()); S.rules = S.rules.filter((r) => r.id !== rid); send('rule_removed', { id: rid }); return json(res, { ok: true })
  }
  if (p === '/api/seed') { S.portal.seed = b.seed; S.portal.brand = ['StreamMax', 'Vidora', 'FlixNow'][b.seed % 3]; send('state', S); return json(res, S) }
  if (p === '/api/reset') {
    const keep = b.hard ? { rules: [], runs: [], evals: [] } : { rules: S.rules, runs: S.runs, evals: S.evals }
    S = { ...base(), ...keep, portal: { ...base().portal, seed: S.portal.seed, brand: S.portal.brand } }
    send('state', S); return json(res, S)
  }
  if (p === '/api/charge-again') { log('merchant billed again: $17.99', 'warn'); return json(res, msg('agent', 'StreamMax just billed you $17.99 again after cancelling. I have the proof packet. File a dispute with your bank?', { kind: 'dispute' })) }
  if (p.startsWith('/api/proof/')) return json(res, { run_id: p.split('/').pop(), merchant: 'StreamMax', confirmation: 'CX-1', audit: {}, steps_hash_chain: ['a', 'b'], final_hash: 'b', trace_id: 't', created_at: now() })
  json(res, { detail: 'not found' }, 404)
}).listen(PORT, () => console.log(`mock receipts api on :${PORT}`))
