"""Entry point executed INSIDE a smol microVM: runs the worker agent loop (Notte browser + planner + guard,
traced to traceroot) and streams every event to the host as `EVT {json}` lines on stdout.
The host never trusts these events for success: it audits the result from a *different* microVM."""
import json
import os
import sys
import time

os.environ["RECEIPTS_IN_VM"] = "1"
payload = json.load(open(os.path.join(os.path.dirname(__file__), "payload.json")))

import core  # noqa: E402


def emit(type_, data):
    sys.stdout.write("EVT " + json.dumps({"type": type_, "data": data}, default=str) + "\n")
    sys.stdout.flush()


core.bus.publish = emit
core.store.rules = payload["rules"]
run = payload["run"]
core.worker_loop(run, payload["extra"], time.time())
emit("pages", run.get("_pages", {}))
core.trace_flush()
emit("worker_done", {"claim": run.get("claim"), "status": run.get("status")})
