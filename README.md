<div align="center">

<a href="https://vnmoorthy.github.io/receipts/site/"><img src="docs/render/hero-3d.png" alt="Receipts — the agent that doesn't trust itself" width="100%"/></a>

# Receipts

### The personal agent that doesn't trust itself.

**It cancels the subscriptions you forgot about, learns every dark pattern from its own failed traces, and never tells you "done" until an independent auditor in a hardware-isolated microVM has checked your real account.**

[![Built at Personal Agents Hackathon](https://img.shields.io/badge/built%20at-Personal%20Agents%20Hackathon%20SF-c6ff3d?style=for-the-badge&labelColor=07080b)](#)
[![Notte](https://img.shields.io/badge/browser-Notte-c6ff3d?style=for-the-badge&labelColor=07080b)](https://www.notte.cc)
[![smol machines](https://img.shields.io/badge/sandbox-smol%20machines-c6ff3d?style=for-the-badge&labelColor=07080b)](https://smolmachines.com)
[![traceroot](https://img.shields.io/badge/traces-traceroot-c6ff3d?style=for-the-badge&labelColor=07080b)](https://traceroot.ai)
[![OpenAI](https://img.shields.io/badge/LLM-OpenAI-c6ff3d?style=for-the-badge&labelColor=07080b)](https://openai.com)
[![License: MIT](https://img.shields.io/badge/license-MIT-white?style=for-the-badge&labelColor=07080b)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/vnmoorthy/receipts/ci.yml?style=for-the-badge&labelColor=07080b&label=CI)](https://github.com/vnmoorthy/receipts/actions)
[![Stars](https://img.shields.io/github/stars/vnmoorthy/receipts?style=for-the-badge&labelColor=07080b&color=5ef6ff)](https://github.com/vnmoorthy/receipts/stargazers)

[**🌐 Website**](https://vnmoorthy.github.io/receipts/site/) · [**Quickstart**](#-quickstart) · [**How it works**](#-how-it-works) · [**Architecture**](#-architecture) · [**Results**](#-real-results) · [**Demo script**](deck/STORYBOARD.md) · [**Pitch deck**](https://vnmoorthy.github.io/receipts/deck/) · [**PPTX**](deck/Receipts.pptx)

</div>

---

> *"I cancelled my gym in March. They billed me in April. My agent said it was done. **It lied.**"*

Personal agents are great at **claiming** they finished a task. The web is full of **dark patterns**, built to make that claim false: a "Cancel my membership" button that actually *pauses* you, a retention modal, a link in 12px grey fine print, a "cancellations by phone only" notice that isn't true.

**Receipts** is a personal agent built around one rule: **a claim isn't a result.**

<div align="center">
<img src="docs/demo.gif" alt="Run 1 caught lying (UNVERIFIED: paused) → learns from its trace → Run 2 VERIFIED on an unseen site" width="100%"/>
<sub>A real run, recorded live: caught lying → learns from its own trace → verified on a site it has never seen.</sub><br/><br/>
<img src="docs/screenshot.png" alt="Receipts mission control" width="100%"/>
<sub>Mission control: live Notte browser, agent trace with fired rules, self-written playbook, auditor stamps, evals, and the approval phone.</sub>
</div>

<div align="center"><img src="docs/hero.png" alt="Run 1 unverified, Run 2 verified" width="100%"/></div>

## ✨ What it does

| | |
|---|---|
| 🧾 **Finds zombie subscriptions** | Unused gym, doubled streaming price, duplicate storage. It shows what's leaking per year. |
| 📱 **Asks before it acts** | You approve each cancellation on your phone (iMessage via Photon, or the in-app phone) under a **zero-spend mandate**. |
| 🌐 **Drives a real browser** | A **Notte** cloud browser does the work, with a live viewer embedded in the dashboard. Credentials come from a vault and **never enter the model's prompt or the traces**. |
| 🛡️ **Refuses to be upsold** | A **deterministic, non-LLM zero-spend guard** blocks any click that accepts an offer, a discount or a plan change. |
| 🔍 **Never grades its own homework** | When the worker says "done", an **independent auditor** boots a **smol microVM** (about 1–4 s), opens a *separate* Notte session on the real account page, and checks the status with code, not an LLM. Paused ≠ cancelled. |
| 🧠 **Learns from its own traces** | Every step is a **traceroot** span. When the auditor says *UNVERIFIED*, the rule writer (gpt-5.4) pulls the run's spans back from traceroot, finds the step where it was fooled, and writes **named, site-agnostic dark-pattern rules** that cite span ids. |
| 🎲 **Proves it generalised** | A judge picks a seed and the portal is **re-skinned**: new brand, new labels, new button order, modal or inline. Run 2 uses the playbook on a site it has never seen. |
| 🤖 **Survives an adversary AI** | **Adversary mode**: a second model (gpt-5.4) reads the agent's playbook and **invents a brand-new dark pattern built to beat it**: new deceptive copy, fine print and layout, generated live. The agent has to win against a trap that didn't exist a minute ago. That's self-play for consumer protection. |
| 🔏 **Keeps receipts** | Each verified cancellation produces a **tamper-evident proof packet**: a SHA-256 hash chain over every step plus the auditor's verdict, the trace id and the Notte session id. |
| ⚖️ **Fights back** | If the merchant bills you again, Receipts asks once and then **files a dispute** on your bank portal, with the proof attached. |

## 📊 Real results

Measured live on the demo portal. These numbers are real runs, not hard-coded.

| Run | Rules | Site | Steps | Time | Cost | Agent claimed | Auditor found | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 | none | IronTemple Fitness (seed 0) | 7 | 25.7 s | $0.0031 | "cancellation is complete" | **paused** | ❌ UNVERIFIED |
| learn | — | 22 spans read back from traceroot | — | ~15 s | — | 3 rules written | — | 📚 |
| 2 | 3 learned | **Summit Athletic Club (seed 7, never seen)** | 8 | 28.1 s | $0.0053 | "cancelled, SA-46229" | **cancelled, SA-46229** | ✅ VERIFIED |
| adversary | 3 learned | **AI-invented trap** "Northforge Fitness": `Complete My Cancellation` = hold, real path hidden in "See membership closure options" | 10 | 69.3 s | $0.0068 | "cancelled, IT-48213" | **cancelled** | ✅ VERIFIED |
| dispute | — | Northwind Bank | 6 | 19.6 s | $0.004 | "dispute filed" | **D-7731 filed** | ✅ VERIFIED |

Rules it wrote for itself after run 1:

```text
avoid-retention-pause-substitutes             treat pause / freeze / hold / downgrade as a retention detour, not a cancel
distrust-final-cta-after-retention-steps      read the text around the final button: "billing resumes" means it's not a cancel
verify-real-account-status-before-claiming-success   success = the live account page says Cancelled, not a thank-you screen
```

> **The insight:** a $0.005 small model with a playbook it wrote itself, checked by an independent auditor, is more trustworthy than a big model you have to take at its word.

## 🆚 Why this is different

| | Typical browser agent | **Receipts** |
|---|---|---|
| Who decides "done"? | The same LLM that did the work | An **independent auditor** in a separate microVM, using deterministic code |
| A "Cancel" button that actually pauses you | Reports success | Catches it: **UNVERIFIED · account actually paused** |
| Learning from mistakes | Prompt tweaks by a human | **Writes its own rules** from its traceroot trace, each citing span ids |
| Proving it generalised | Same site, same seed | Judge-chosen **re-skin**: new brand, labels and layout |
| Retention offers and upsells | Up to the model | **Non-LLM zero-spend guard** blocks them |
| Credentials | Often pasted into the prompt | **Vault intent**: the model never sees them |
| Evidence afterwards | Chat transcript | **Hash-chained proof packet** that goes straight into a dispute |
| Cost per cancellation | Big model | **~$0.005** (gpt-4.1-mini plus a learned playbook) |

## 🧠 How it works

```mermaid
sequenceDiagram
    autonumber
    actor U as You (phone)
    participant D as Dashboard
    participant W as Worker agent<br/>gpt-4.1-mini + guard
    participant N as Notte cloud browser
    participant P as Merchant portal
    participant A as Auditor<br/>(smol microVM)
    participant T as traceroot
    participant R as Rule writer<br/>gpt-5.4

    U->>D: Cancel IronTemple? YES
    D->>W: start run (zero-spend mandate)
    loop each step (traced span)
        W->>N: observe()
        N->>P: real page
        W->>W: plan next action (+ playbook)
        W->>W: zero-spend guard (deterministic)
        W->>N: execute(click / fill / vault login)
        W-->>T: span: action, observation, thought
    end
    W->>D: claims "done"
    D->>A: verify (never trust the worker)
    A->>N: separate session, scrape account page
    A->>D: status = paused → UNVERIFIED
    D->>R: learn from run 1
    R->>T: GET /api/v1/public/traces/{id}
    R->>D: named rules citing span ids
    Note over P: judge re-skins the portal (seed)
    D->>W: run 2 with playbook
    W->>D: claims "done"
    A->>D: status = cancelled → VERIFIED + proof packet
    D->>U: ✅ Cancelled & verified. $479.88/yr saved.
```

## 🏗 Architecture

<img src="docs/architecture.png" alt="Receipts architecture" width="100%"/>

```mermaid
flowchart LR
    subgraph Client["🖥 Dashboard (React · Vite · Tailwind · framer-motion)"]
        UI[Mission control] <-->|SSE /api/events| API
        Phone[Approval phone]
    end
    subgraph Server["⚙️ FastAPI (backend/app.py)"]
        API[REST + SSE bus] --> Worker
        API --> Learn[Rule writer · gpt-5.4]
        API --> Proof[Proof packets · SHA-256 chain]
        Worker[Worker agent · gpt-4.1-mini planner] --> Guard[Zero-spend guard · deterministic]
        Worker --> Vault[Vault credential injection]
        Playbook[(Playbook rules)] --> Worker
        Learn --> Playbook
    end
    subgraph Sandbox["🔒 smol machines microVM"]
        Auditor[Auditor · stdlib Python · regex verdict]
    end
    subgraph Cloud["☁️ Sponsor cloud"]
        Notte[Notte cloud browser + live viewer]
        NotteScrape[Notte scrape · separate session]
        TR[traceroot · spans + public API]
        OAI[OpenAI]
        IM[Photon iMessage]
    end
    subgraph Web["🌐 Portals (public via Cloudflare tunnel)"]
        Merchant[Merchant portal · dark patterns · seeded re-skin]
        Bank[Northwind Bank · disputes]
    end
    Worker -->|observe / execute| Notte --> Merchant
    Notte --> Bank
    API --> Auditor --> NotteScrape --> Merchant
    Worker -. spans .-> TR
    Learn -->|read trace back| TR
    Worker --> OAI
    Learn --> OAI
    API --> IM --> Phone
    Notte -. viewer_url iframe .-> UI
```

### Sponsor stack: what each piece really does

| Sponsor | Role in Receipts | Where |
|---|---|---|
| **Notte** | Cloud browser sessions, `observe()` → `execute()` action loop, embedded **live viewer**, a second **independent scrape** session for the auditor | `backend/core.py` → `execute_run`, `do_step`, `AUDITOR_SCRIPT` |
| **smol machines** | Each audit boots a **fresh hardware-isolated microVM** (`python:3.12-alpine`). The checker shares no process, memory or state with the maker | `backend/core.py` → `run_audit` |
| **traceroot** | Every run and step is an `@observe` span (action, thought, page observation). The rule writer **reads the trace back** through traceroot's public API to learn | `backend/core.py` → `fetch_trace_spans`, `learn` |
| **OpenAI** | `gpt-4.1-mini` plans each browser step cheaply. `gpt-5.4` reflects offline on failed traces and writes the playbook | `planner`, `learn` |
| **Photon** | Approvals and receipts as real iMessages (`MY_PHONE`), mirrored in the in-app phone | `send_imessage` |

## 🚀 Quickstart

Requirements: macOS on Apple Silicon (for smol microVMs; elsewhere set `RECEIPTS_AUDITOR=subprocess`), Python 3.12, [uv](https://docs.astral.sh/uv/), Node 20+ with pnpm, and `cloudflared`.

```bash
git clone https://github.com/vnmoorthy/receipts && cd receipts
./setup.sh                # python deps + frontend build + .env
$EDITOR .env              # NOTTE_API_KEY, OPENAI_API_KEY, TRACEROOT_API_KEY
./run.sh                  # public tunnel + dashboard on http://localhost:8787
```

Then open **http://localhost:8787** and:

1. Press **Cancel** on the gym card, then **YES** on the phone (or **Run 1 · no rules**). Watch the live browser. The agent claims success; the auditor stamps **UNVERIFIED** (the account is actually *paused*).
2. Press **Learn from trace**. Rules appear in the Playbook, each citing the traceroot span ids it came from.
3. Type any seed and press **Re-skin**. The portal becomes a different brand with different labels and layout.
4. Press **Run 2 · with rules**. Rule chips fire as traps appear, and the auditor stamps **VERIFIED** with a confirmation number. The savings counter ticks.
5. Press **Adversary · invent a trap**. An AI reads the playbook and redesigns the cancel flow to beat it. Run again and watch who wins.
6. Press **Charge me again**, then **YES**. The agent files a dispute on the bank portal with the proof packet.
7. Delete a rule from the Playbook and the agent gets fooled again. The learning is real.

### Real iMessage approvals (Photon)

```bash
cd backend/imessage && npm install && cd ../..
echo "MY_PHONE=+15551234567" >> .env      # your number or Apple ID email
```

Give **Full Disk Access** to the app that runs `./run.sh` (System Settings → Privacy & Security → Full Disk Access), then restart it. Receipts launches a Photon `imessage-kit` sidecar that texts you each approval and receipt. **Text back** `YES`, `NO`, `cancel my gym` or `status` and the agent acts on it.

### Development

```bash
cd frontend && pnpm dev                       # :5173, proxies /api → :8787
cd backend && ../.venv/bin/python -m pytest -q # portal tests
scripts/e2e.sh 7                               # live: run 1 → learn → re-skin → run 2
```

## 🗂 Repository layout

```
receipts/
├── backend/
│   ├── app.py          FastAPI: REST + SSE, approvals, disputes, proof packets, serves the dashboard
│   ├── core.py         worker agent, zero-spend guard, smol auditor, traceroot tracing, rule writer
│   ├── portal.py       mock merchant portal (dark patterns + seeded re-skin) and Northwind Bank
│   └── test_portal.py
├── frontend/           React mission-control dashboard (Vite, Tailwind v4, framer-motion)
├── deck/               10-slide motion-graphics pitch deck (HTML + PPTX) and 3-minute storyboard
├── docs/               architecture diagram, hero image, screenshots
├── CONTRACT.md         API contract between dashboard and backend
├── run.sh · setup.sh
```

## 🔐 Trust & safety by design

- **Maker ≠ checker.** The auditor runs in a separate microVM with a separate browser session and decides with deterministic code. The worker's claim never counts as success.
- **Zero-spend mandate.** Offers, discounts and plan changes are blocked by a non-LLM guard, so a prompt injection can't talk it into "Claim 50% off".
- **Secrets stay out of the model.** The planner emits a `login` intent; the runtime fills credentials from the vault. They never appear in prompts or traces.
- **Human in the loop.** Every cancellation and dispute needs an explicit YES.
- **Tamper-evident receipts.** A hash-chained proof packet per verified run, with no "notarised" overclaims.

## ❓ FAQ

<details><summary><b>Isn't the merchant portal fake?</b></summary>

On purpose. You can't test dark patterns repeatably (or legally) on a real gym's account during a demo. Everything around the portal is real: the Notte cloud browser reaches it over the public internet, the LLM planning is real, and so are the smol microVM auditor and the traceroot traces. The portal reproduces patterns found in the wild, and a seed re-skins brand, labels and layout so the agent can't memorise it.
</details>

<details><summary><b>Why not just use a bigger model?</b></summary>

We tried. gpt-4.1 sometimes reads the fine print and sometimes doesn't. A bigger model makes "sometimes" more likely, but it never makes it a guarantee. The guarantee comes from checking real state with code. The big model (gpt-5.4) runs once, offline, to write rules that make every future cheap run better.
</details>

<details><summary><b>How is this different from caching a script?</b></summary>

A cached script replays clicks for one site and breaks when the layout changes. Receipts' rules are named, site-agnostic behaviours (`avoid-retention-pause-substitutes`, `verify-real-account-status-before-claiming-success`). Run 2 succeeded on four re-skinned sites it had never seen (seeds 3, 7, 12 and 21).
</details>

<details><summary><b>Why a microVM for the auditor?</b></summary>

Maker-checker only works when the checker is independent. The auditor shares no process, memory or browser session with the worker, so a confused or prompt-injected worker can't touch the verdict. It boots in about 1–4 s.
</details>

<details><summary><b>Does it work on Linux or Intel Macs?</b></summary>

Yes. Set `RECEIPTS_AUDITOR=subprocess`. The auditor then runs as an isolated subprocess with the same deterministic check (weaker isolation), and the dashboard shows it as a fallback.
</details>

## ⭐ Star history

<a href="https://star-history.com/#vnmoorthy/receipts&Date"><img src="https://api.star-history.com/svg?repos=vnmoorthy/receipts&type=Date&theme=dark" alt="Star history" width="600"/></a>

## 🛣 Roadmap

- [ ] Real merchant connectors through Notte Functions, compiled from verified traces (no LLM on the happy path)
- [ ] Bank feed ingestion to find zombie subscriptions automatically
- [ ] Shared, anonymised playbook: every cancellation makes the agent better for every user
- [ ] Company grade cards ("IronTemple: D−, 5 dark patterns")
- [ ] Email channel via Primitive for merchant confirmations

## 🤝 Contributing

PRs welcome, especially **new dark patterns** for the portal mutator and **auditor checks** for new task types. Read [CONTRIBUTING.md](CONTRIBUTING.md). Security reports go to [SECURITY.md](SECURITY.md).

## 🙏 Built with

[Notte](https://www.notte.cc) · [smol machines](https://smolmachines.com) · [traceroot](https://traceroot.ai) · [OpenAI](https://openai.com) · [Photon](https://photon.codes). Built in one day at the **Personal Agents Hackathon**, San Francisco, December 13, 2026.

<div align="center"><sub>All merchants and banks in the demo (IronTemple Fitness, PulseForge Gym, Summit Athletic Club, Northwind Bank) are fictional.</sub></div>
