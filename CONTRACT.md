# Receipts — shared build contract (do not change without telling the lead)

Product: **Receipts** — the cancellation agent that doesn't trust itself.
A worker agent (OpenAI planner + Notte cloud browser) cancels a subscription on a merchant
portal full of dark patterns. An independent **auditor** (runs in a smol-machines microVM,
separate Notte session) verifies the *real* account status before the user is told "done".
When the worker gets fooled, a **rule writer** reads the failed run's traceroot trace and
writes named dark-pattern rules that cite span ids. Run 2 (fresh session, new judge-chosen
seed that re-skins/shuffles the portal) uses the rules and succeeds. If the merchant bills
again, the agent files a dispute on the bank portal with the proof packet.

Single FastAPI server on port 8000 (repo: `receipts/backend`), exposed publicly via a
cloudflared tunnel so the Notte cloud browser can reach the portals.

Layout:
```
receipts/
  backend/app.py        FastAPI app: mounts portal router, /api, serves frontend/dist at /
  backend/portal.py     mock merchant portal + mock bank (router + in-memory state)
  backend/agent.py ...  worker, auditor, rules, tracing (lead)
  frontend/             Vite + React + TS + Tailwind, builds to frontend/dist
```

## portal.py interface (Python)
```python
router: fastapi.APIRouter         # mounted at root; defines /portal/* and /bank/* routes
def get_state() -> dict           # {"seed", "brand", "account": {"email","status","plan","price","next_bill","confirmation"}, "charges":[...], "disputes":[...]}
def reset() -> None               # status=active, charges/disputes cleared, seed kept
def set_seed(seed: int) -> dict   # re-skin/shuffle; returns get_state()
def charge_again() -> dict        # merchant bills again (adds a bank transaction dated today); returns the charge
def magic_token() -> str          # token for GET /portal/magic/{token} (logs in w/o form; used by auditor)
DEMO_EMAIL = "alex@receipts.dev"; DEMO_PASSWORD = "hunter2-demo"
```
Account status values: `active` | `paused` | `cancelled` (plus `discounted` if a retention offer was accepted).

## HTTP API (frontend <-> backend), all JSON, same origin
- `GET  /api/state` -> State
- `GET  /api/events` -> SSE stream; each message `data: {"type": ..., "data": ...}`
  types: `state` (full State), `run_started` (Run), `step` ({run_id, step}), `run_updated` (Run),
  `audit_started` ({run_id}), `audit_result` ({run_id, audit}), `rule_added` (Rule),
  `rule_removed` ({id}), `message` (Message), `log` ({level, text})
- `POST /api/cancel/request` {sub_id} -> Message (agent asks for approval on the phone)
- `POST /api/approve` {message_id, answer: "yes"|"no"} -> {ok}   (yes on a cancel approval starts a run; yes on a dispute approval starts the dispute)
- `POST /api/run` {use_rules: bool} -> Run   (direct start, bypasses approval; for the control panel)
- `POST /api/learn` {run_id} -> Rule[]  (reads trace, writes rules)
- `DELETE /api/rules/{id}` -> {ok}
- `POST /api/seed` {seed: int} -> State
- `POST /api/reset` {hard?: bool} -> State   (hard also wipes rules + runs)
- `POST /api/charge-again` -> Message (agent detects re-bill, asks to dispute)
- `GET  /api/proof/{run_id}` -> ProofPacket (downloadable JSON)

### Types
```ts
State = {
  subscriptions: {id, merchant, amount, cadence: "mo"|"yr", status: "active"|"cancelling"|"cancelled"|"zombie", flag?: string, logo: string}[],
  savings_per_year: number,           // only counts auditor-VERIFIED cancellations
  leaking_per_year: number,
  rules: Rule[], runs: Run[], messages: Message[],
  portal: {seed, brand, status, public_url}, bank: {charges: any[], disputes: any[]},
  backends: {notte, openai, traceroot, smol, imessage}: each "live"|"fallback"|"off",
  current_run_id: string|null,
  evals: {run_id, seed, use_rules, verified, steps, duration_s, cost_usd, rules_fired}[]
}
Run = {id, kind: "cancel"|"dispute", use_rules, seed, brand,
  status: "queued"|"running"|"claimed_success"|"auditing"|"verified"|"unverified"|"failed",
  claim?: string, steps: Step[], viewer_url?: string, session_id?: string,
  trace_id?: string, trace_url?: string, audit?: Audit,
  metrics: {steps, duration_s, tokens, cost_usd}, started_at, finished_at?}
Step = {n, thought, action, target?, url?, rule_fired?: string, guard?: string, span_id?: string, ts, ok: boolean}
Audit = {status: string, confirmation?: string, verified: boolean, vm_id?: string, boot_ms?: number, backend: "smol"|"subprocess", evidence?: string, ts}
Rule = {id, name, trigger, instruction, source_run, source_spans: string[], created_at, hits}
Message = {id, from: "agent"|"user", text, ts, approval?: {kind: "cancel"|"dispute", sub_id?, answered?: "yes"|"no"}}
ProofPacket = {run_id, merchant, confirmation, audit, steps_hash_chain: string[], final_hash, trace_id, created_at}
```
