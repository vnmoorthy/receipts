"""Receipts API server: dashboard API + SSE, mock merchant/bank portals, built frontend."""
from __future__ import annotations

import asyncio
import json
import threading
from pathlib import Path

from fastapi import Body, FastAPI, HTTPException
from fastapi.responses import FileResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

import core
import portal

app = FastAPI(title="Receipts")
app.include_router(portal.router)
DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"


@app.on_event("startup")
async def _startup():
    core.bus.loop = asyncio.get_running_loop()
    core.start_imessage_sidecar()
    core.prewarm_auditor()
    core.prewarm_worker()


@app.on_event("shutdown")
def _shutdown():
    core.stop_imessage_sidecar()


@app.post("/api/imessage/inbound")
def api_imessage_inbound(body: dict = Body(...)):
    """A reply you sent from your phone (forwarded by the Photon sidecar)."""
    text = (body.get("text") or "").strip()
    low = text.lower().strip(" .!")
    pending = [m for m in core.store.messages if m.get("approval") and not m["approval"].get("answered")]
    if low in ("yes", "y", "yep", "yeah", "approve", "ok", "do it", "no", "n", "nope", "stop", "cancel it") and pending:
        return api_approve({"message_id": pending[-1]["id"], "answer": "no" if low in ("no", "n", "nope", "stop") else "yes"})
    if "price" in low or "overcharg" in low:
        core.add_message(text, "user")
        _start("pricecheck", False, dict(PRICECHECK))
        return core.add_message("Checking Spotify's real price on spotify.com now…")
    if "cancel" in low:
        target = next((s for s in core.subscriptions() if s["id"] != "gym" and s["merchant"].split()[0].lower() in low), None)
        return api_cancel_request({"sub_id": target["id"] if target else "gym"})
    if low in ("status", "savings"):
        st = core.get_state()
        core.add_message(text, "user")
        return core.add_message(f"Recovered ${st['savings_per_year']}/yr (auditor-verified). Still leaking ${st['leaking_per_year']}/yr.")
    core.add_message(text, "user")
    return core.add_message("I can cancel subscriptions for you. Try \"cancel my gym\", or reply YES / NO to a pending request.")


@app.get("/api/state")
def api_state():
    return core.get_state()


@app.get("/api/events")
async def api_events():
    q = core.bus.subscribe()

    async def gen():
        try:
            yield f"data: {json.dumps({'type': 'state', 'data': core.get_state()}, default=str)}\n\n"
            while True:
                try:
                    msg = await asyncio.wait_for(q.get(), timeout=15)
                    yield f"data: {msg}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            core.bus.unsubscribe(q)

    return StreamingResponse(gen(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


def _start(kind: str, use_rules: bool, extra: dict | None = None):
    try:
        return core.start_run(kind, use_rules, extra)
    except RuntimeError as e:
        raise HTTPException(409, str(e))


PRICECHECK = {"target_url": "https://www.spotify.com/us/premium/", "plan": "Spotify Premium Individual",
              "domain": "spotify.com", "billed": "$12.99"}


@app.post("/api/run")
def api_run(body: dict = Body(default={})):
    if body.get("kind") == "pricecheck":
        run = _start("pricecheck", False, dict(PRICECHECK))
        core.push_state()
        return run
    run = _start("cancel", bool(body.get("use_rules", True)))
    core.push_state()
    return run


@app.post("/api/cancel/request")
def api_cancel_request(body: dict = Body(...)):
    sub = next((s for s in core.subscriptions() if s["id"] == body.get("sub_id")), None)
    if not sub:
        raise HTTPException(404, "unknown subscription")
    core.add_message(f"Cancel {sub['merchant']}", "user")
    if sub["id"] == "stream":
        return core.add_message(
            f"Before you cancel {sub['merchant']}: want me to check its REAL current price on {PRICECHECK['domain']} (live site, read-only) "
            f"so you know if you're being overcharged?", approval={"kind": "pricecheck", "sub_id": sub["id"]})
    if sub["id"] != "gym":
        return core.add_message(f"{sub['merchant']} doesn't have a portal connector in this demo yet — I've queued it and will "
                                f"watch for its next ${sub['amount']} charge.")
    return core.add_message(
        f"Cancel {sub['merchant']} (${sub['amount']}/{sub['cadence']})? Zero-spend mandate: I'll refuse every offer, pause or "
        f"plan change, and I won't call it done until my auditor verifies it.",
        approval={"kind": "cancel", "sub_id": sub["id"]})


@app.post("/api/approve")
def api_approve(body: dict = Body(...)):
    mid, ans = body.get("message_id"), body.get("answer", "no")
    m = next((x for x in core.store.messages if x["id"] == mid), None)
    if not m or not m.get("approval"):
        raise HTTPException(404, "no such approval")
    if m["approval"].get("answered"):
        return {"ok": True, "already": True}
    m["approval"]["answered"] = ans
    core.store.save()
    core.bus.publish("message", m)
    core.add_message("YES" if ans == "yes" else "NO", "user")
    if ans != "yes":
        core.add_message("Okay, standing down. Nothing was changed.")
        return {"ok": True}
    kind = m["approval"]["kind"]
    if kind == "cancel":
        has_rules = bool(core.store.rules)
        _start("cancel", has_rules)
        core.add_message("On it. Opening a fresh cloud browser" + (f" with my playbook ({len(core.store.rules)} rules)…" if has_rules else "…"))
    elif kind == "pricecheck":
        _start("pricecheck", False, dict(PRICECHECK))
        core.add_message("Opening spotify.com in a fresh cloud browser…")
    elif kind == "dispute":
        _start("dispute", True, m["approval"].get("extra"))
        core.add_message("Filing the dispute with your proof packet…")
    core.push_state()
    return {"ok": True}


@app.post("/api/learn")
def api_learn(body: dict = Body(...)):
    run_id = body.get("run_id")
    if not run_id:
        cands = [r for r in core.store.runs if r["kind"] == "cancel" and r["status"] == "unverified"]
        if not cands:
            raise HTTPException(400, "no unverified run to learn from")
        run_id = cands[-1]["id"]
    try:
        rules = core.learn(run_id)
    except ValueError as e:
        raise HTTPException(404, str(e))
    core.push_state()
    return rules


@app.delete("/api/rules/{rule_id}")
def api_delete_rule(rule_id: str):
    with core.store.lock:
        core.store.rules = [r for r in core.store.rules if r["id"] != rule_id]
        core.store.save()
    core.bus.publish("rule_removed", {"id": rule_id})
    core.push_state()
    return {"ok": True}


@app.post("/api/seed")
def api_seed(body: dict = Body(...)):
    portal.set_seed(int(body.get("seed", 0)))
    core.log(f"portal re-skinned with seed {body.get('seed')} → {portal.get_state()['brand']}")
    core.push_state()
    return core.get_state()


@app.post("/api/adversary")
def api_adversary():
    if core.store.current_run_id:
        raise HTTPException(409, "a run is in progress")
    spec = core.adversary()
    return {"spec": spec, "state": core.get_state()}


@app.post("/api/reset")
def api_reset(body: dict = Body(default={})):
    if core.store.current_run_id:
        raise HTTPException(409, "a run is in progress")
    portal.reset()
    with core.store.lock:
        core.store.verified_merchants = {}
        core.store.messages = []
        if body.get("hard"):
            core.store.rules, core.store.runs, core.store.evals = [], [], []
            portal.set_seed(0)
        core.store.save()
    core.log("demo reset" + (" (hard: rules, runs and evals wiped)" if body.get("hard") else ""))
    core.push_state()
    return core.get_state()


@app.post("/api/charge-again")
def api_charge_again():
    ch = portal.charge_again()
    ps = portal.get_state()
    vm = core.store.verified_merchants.get(ps["brand"])
    conf = (vm or {}).get("confirmation")
    run_id = (vm or {}).get("run_id")
    pk = core.proof(run_id) if run_id else None
    core.push_state()
    if not vm:
        return core.add_message(f"Heads up: {ps['brand']} charged you ${ch.get('amount', 39.99)}. This membership isn't verified-cancelled yet.")
    extra = {"amount": f"${ch.get('amount', 39.99)}", "merchant": ps["brand"], "evidence": conf or "",
             "details": f"Cancelled on {ps['account'].get('cancelled_on', 'today')}, confirmation {conf}. Proof hash {pk['final_hash'][:16]}."}
    return core.add_message(
        f"🚨 {ps['brand']} charged you ${ch.get('amount', 39.99)} AFTER you cancelled (conf #{conf}). "
        f"I have a tamper-evident proof packet. File a dispute with Northwind Bank?",
        approval={"kind": "dispute", "extra": extra})


@app.get("/api/proof/{run_id}")
def api_proof(run_id: str):
    try:
        return JSONResponse(core.proof(run_id), headers={"Content-Disposition": f'inline; filename="receipts-proof-{run_id}.json"'})
    except ValueError:
        raise HTTPException(404, "unknown run")


if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/")
    def index():
        return FileResponse(DIST / "index.html")
