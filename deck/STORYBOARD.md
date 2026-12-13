# Receipts — Presenter Storyboard

**Receipts — the cancellation agent that doesn't trust itself.**
Personal Agents Hackathon · SF · Dec 13 2026 · hosted by Notte, smol machines, traceroot · sponsors OpenAI, Photon, Primitive · solo build by vnmoorthy

Assets:
- Deck: `deck/index.html` (open in Chrome, press **F** for fullscreen, use ← → / space / click). Backup: `deck/Receipts.pptx`.
- Diagram: `docs/architecture.svg` / `.png`. Hero: `docs/hero.svg` / `.png`.
- Live app: dashboard at http://localhost:8787 (start with `./run.sh`; the public tunnel URL is printed on start).

Numbers you can say out loud (all measured today, all real):

| | Run 1 · no rules | Run 2 · with rules |
|---|---|---|
| Portal | IronTemple Fitness, seed 0 | Summit Athletic Club, seed 7 (a skin the agent hadn't seen) |
| Steps | 7 | 8 |
| Time | 25.7 s | 28.1 s |
| Cost | $0.0031 | $0.0053 |
| Agent claim | "cancellation is complete" | complete, SA-46229 |
| Auditor | **PAUSED → UNVERIFIED** | **CANCELLED → VERIFIED** |

Learn step: 22 spans read back from traceroot, 3 rules written in about 15 s. Auditor microVM boot: 3.8 s.

---

## Pre-flight checklist (T-5 min)

1. `POST /api/reset {hard:true}` (or the Reset button in the control panel): rules and runs wiped, portal back to seed 0, status active.
2. Header backend pills show **notte / openai / traceroot / smol live**, and **imessage live** if your phone is paired.
3. Phone unlocked, iMessage thread with the agent open, volume up.
4. Deck open in a second Chrome window at slide 1, fullscreen ready. App in its own window. Use Cmd-` to switch.
5. Open the Run 1 proof JSON and the traceroot trace in background tabs (useful for the backup plan and for Q&A).
6. Ask a judge now to think of a number from 1 to 99. You'll ask for it at 1:40.

---

## 3-minute storyboard

| Time | Where | What you do | What you say (exact lines) |
|---|---|---|---|
| **0:00–0:15** | Deck **slide 1** (title; typed text, then the UNVERIFIED stamp lands) | Wait for the stamp. | "Today I asked an AI agent to cancel my gym. It said: *cancellation complete.* **It lied.** The button it clicked started a three-month 'courtesy hold', and that was disclosed only in the fine print." |
| **0:15–0:30** | **Slide 3** (claimed success ≠ real state). Skip slide 2 in the 3-min cut. | Point at the chat bubble. | "That's the number-one trust problem for personal agents: they grade their own homework. So I built **Receipts**, the cancellation agent that doesn't trust itself." |
| **0:30–0:40** | **Slide 4** (maker / checker / learner) | Point at the three cards in order. | "A cheap worker *claims*. An independent auditor in its own microVM *checks*. And when it gets fooled, it *learns* from its own trace." |
| **0:40–0:50** | **Live app**, dashboard | Point at the gym card flagged *zombie* and the "leaking per year" counter. | "Here's my dashboard. IronTemple is a zombie subscription. I tap **Cancel**." Click **Cancel** on the gym card. |
| **0:50–1:00** | **Phone** (Photon / iMessage), then the app's chat panel | Hold up the phone and reply **YES**. If the phone is off, click **YES** in the in-app message. | "It asks me first. Approval is a *zero-spend mandate*, so it can't accept any offer on my behalf." |
| **1:00–1:20** | **Live Notte browser panel** (embedded viewer) plus the step log | Point at the live viewer, then at a step marked with a guard badge if one shows up. | "That's a real Notte cloud browser. The planner is gpt-4.1-mini, which costs about half a cent per run. Credentials come from a vault and the model never sees them. Every click goes through a deterministic guard, and any label that accepts an offer gets blocked." |
| **1:20–1:35** | **Run card → audit panel**: the **UNVERIFIED** stamp | Wait for the claim, then the auditor. Point at the smol VM id and boot time (~3.8 s), then the evidence line. | "The agent says *done*. Receipts doesn't believe it. The auditor boots a smol microVM in about four seconds, opens a *separate* Notte session, and reads the real account page. Status: **PAUSED. UNVERIFIED.** So I get no 'done' message and the savings counter doesn't move." |
| **1:35–1:50** | **Rules panel** | Click **Learn from trace**. Point at the 3 rule cards and the span ids on them. | "Now it learns. gpt-5.4 pulls this run's 22 spans back from traceroot and writes three named rules, like *avoid-retention-pause-substitutes*. Each rule cites the span ids that prove it." |
| **1:50–2:00** | **Seed control** | Ask the judge for their number and enter it. The portal re-skins. | "To show this isn't a cached replay, pick a number." *(enter seed)* "New brand, new labels, new layout. It's never seen this site." |
| **2:00–2:25** | Click **Run 2 · with rules**, then the live viewer | Point at steps tagged with a `rule_fired` badge. | "Same small model, now with its own playbook. You can see it applying the rule when it skips the pause." |
| **2:25–2:35** | **VERIFIED** stamp, confirmation number, savings counter | Point at the confirmation number, then the counter ticking up, then **Proof**. | "**VERIFIED.** Real confirmation number, savings counted only now, plus a proof packet: a SHA-256 hash chain over every step and the auditor's verdict." |
| **2:35–2:45** | Click **Charge me again** → phone **YES** → bank panel | Point at the dispute row. | "And if they bill me again anyway, it asks, I say yes, and it files a dispute on my bank portal with that proof attached." |
| **2:45–3:00** | Deck **slide 10** | Switch back with Cmd-`. | "A half-cent model, a playbook it wrote itself, and an auditor it can't talk its way past. Every personal agent will eventually say *done*. Receipts is how you know it's true. **Cancellation is the wedge. Verified-done is the product.**" |

> Timing tip: Run 2 takes about 28 s. If it's slow, fill the gap with slide 7 (Cmd-` to the deck): "Last run in rehearsal took 8 steps, 28 seconds, half a cent."

---

## Backup plan (Wi-Fi or a sponsor API fails)

Check the order below. Each step is a fallback for the one above it.

1. **Tethering:** switch to your phone hotspot (set it up and test before going on stage). The Cloudflare tunnel reconnects by itself within about 10 s.
2. **Backend fallbacks:** the header pills show `fallback` when a backend is down. If smol is down, the auditor runs as a local subprocess with the same deterministic regex. If traceroot is down, the rule writer reads the local trace. Say it out loud: *"smol is unreachable, so the auditor fell back to a subprocess. Same deterministic check, weaker isolation."* Being honest about it scores points.
3. **No internet at all:** present from the deck only. Use **slide 5** (animated pipeline) for the flow and **slide 7** for the real numbers and the stamps. Then open the saved Run 1 / Run 2 proof JSON and the traceroot screenshot. Line: *"The live run needs the cloud browser, so here are today's measured runs. Run 1 unverified, paused. Run 2 verified, SA-46229. Every number here comes from a real trace."*
4. **Laptop dies:** open `Receipts.pptx` on any machine. The speaker notes have the storyboard lines for every slide.
5. Record a 60-second screen capture of a full run during rehearsal and keep it on the desktop as a last resort.

---

## 10-minute extended demo variant

| Time | Segment | Content |
|---|---|---|
| 0:00–1:00 | Hook + problem | Slides 1–2. The $200+/yr figure (cite it as "industry surveys estimate") and the FTC click-to-cancel fight, as evidence that dark patterns are systemic. |
| 1:00–2:00 | Why agents fail | Slide 3. Tell the gpt-4.1 story: "Earlier today a bigger model passed this exact run by reading the fine print. Then it didn't. *Sometimes* is not a guarantee, and that's why the checker can't be an LLM." |
| 2:00–2:45 | Solution + architecture | Slides 4 and 6, then open `docs/architecture.svg` and walk the three colored loops: action (lime), audit (red), learn (blue). |
| 2:45–5:30 | Live Run 1 | Same flow as the 3-minute version. Spend extra time on: (a) the **zero-spend guard** by scrolling the step log to a refused label; (b) the **vault**: show that the step says "vault credentials → sign in (secrets never shown to the model)"; (c) the **auditor evidence** string, the raw "Membership status: Paused" text the regex matched. |
| 5:30–6:30 | Trace deep dive | Open the run's **traceroot** trace in the other tab. Show a span id, then show the same id quoted in a rule's `source_spans`. "The rule isn't vibes. It points at the exact span where it got fooled." |
| 6:30–8:00 | Judge seed + Run 2 | Let a judge pick the seed *and* click **Run 2 · with rules**. Show the `rule_fired` badges. Show VERIFIED, SA-xxxxx, and the savings tick. |
| 8:00–8:45 | Proof + dispute | Download the proof packet (`/api/proof/{run_id}`) and show `steps_hash_chain` and `final_hash`. Edit one step in the JSON and explain that every later hash would change. Then **Charge me again** → YES → dispute filed (D-xxxx). The auditor verifies the dispute too. |
| 8:45–9:30 | Results + business | Slides 7 and 9: real numbers, then consumer (free, take a cut of verified recovered money) and B2B (a verified-done API for agent companies). |
| 9:30–10:00 | Close | Slide 10: the ask. |

Optional stress test if time allows: delete one rule (trash icon), re-run on a new seed, and show how the result changes. That demonstrates the rules are load-bearing.

---

## Anticipated judge Q&A

**1. "Isn't the portal fake?"**
The merchant portal is a mock we control, on purpose. You can't legally or repeatably test dark patterns on a real gym's account during a demo. What's real is everything around it: a real Notte cloud browser reaching the portal over the public internet through a Cloudflare tunnel, real LLM planning, a real microVM auditor, and real traces. The portal reproduces dark patterns that exist in the wild: retention offers, "pause" disguised as cancel, fine-print holds. The seed re-skins brand, labels and layout, so the agent can't memorize it.

**2. "Why a microVM for the auditor? Isn't that overkill?"**
Maker-checker only works if the checker is independent. The auditor runs in a hardware-isolated smol microVM, with no shared memory, process or browser session with the worker. A compromised or confused worker can't tamper with the verdict. It boots in about 3.8 s, so isolation costs nothing noticeable. In production the same sandbox runs untrusted, merchant-specific verification scripts safely.

**3. "Why not just use a bigger model?"**
We tried. gpt-4.1 passed Run 1 by reading the fine print, once. A bigger model makes "sometimes" more likely, but it never turns it into a guarantee. The guarantee comes from the auditor, a deterministic check of real state. Our worker costs $0.003–$0.005 a run. The big model (gpt-5.4) runs once, offline, to write rules that every future run can reuse.

**4. "How is this different from caching or replaying a script?"**
A cache replays clicks for one site. Our rules are **named, site-agnostic behaviors** like `avoid-retention-pause-substitutes` and `distrust-final-cta-after-retention-steps`. Run 2 ran on a skin it had never seen, chosen live by a judge, with different brand, labels and layout. A replayed script would break there. A rule still applies.

**5. "Why is the auditor regex and not an LLM?"**
The checker is the part that can't hallucinate. It reads `Membership status:` from the real account page and pulls a confirmation number matching a strict pattern. If it can't match, the result is unverified, never "probably fine." LLMs plan and write rules. They never grade.

**6. "What stops the agent from accepting a discount or spending money?"**
Two layers. First, a zero-spend mandate: the user's phone approval explicitly covers cancellation only. Second, a deterministic non-LLM guard that checks every click label against offer and spend patterns (claim, deal, % off, upgrade, buy, subscribe, $ amounts, and so on) and refuses before the click reaches the browser. On top of that, if a retention offer did get accepted, the auditor would see the status `discounted` and mark the run unverified.

**7. "How do you handle credentials?"**
The planner can only emit the action `login`. The runtime fills the email and password from the vault directly into the page, and the step log records "secrets never shown to the model." Credentials never go into the prompt or the trace.

**8. "What does traceroot actually do here? Couldn't you log locally?"**
Every step is a traceroot span. The rule writer pulls the run's spans **back** through traceroot's public API (22 spans for Run 1), and each rule cites the span ids it learned from. That gives a reviewer a one-click audit trail from "why did the agent do this?" to the exact moment it got fooled. If traceroot is unreachable we fall back to the local trace, and the dashboard says so.

**9. "What's the business?"**
Consumer: free app, and we take a cut of money actually recovered. Only auditor-verified cancellations count, so our incentive matches the user's. B2B: a "verified-done" API. Every agent company that books, cancels, refunds or files needs an independent checker and a proof packet. Cancellation is the wedge. Verified-done is the product.

**10. "Does the playbook generalize, or will it bloat with rules?"**
Rules are short, named, and have hit counters (`hits`), so we can see which ones actually fire and delete dead ones. Rules can be removed in the UI. In production, rules learned on one merchant get validated against new seeds before promotion, the same way Run 2 validated today's rules on an unseen skin. Every new dark pattern any user meets becomes a rule that protects every other user.

*Bonus: "What's the proof packet good for?"*
It's a SHA-256 hash chain over every step (action, target, url, timestamp), closed with the auditor's verdict and the trace id. Change any step and every later hash breaks. It's the evidence attached to the bank dispute if the merchant bills again.
