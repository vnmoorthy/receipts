"""Mock merchant (gym) portal full of dark patterns + mock bank portal.

All state is in-memory and server-side so an independent auditor (different
browser session) sees the truth. Fictional brands only.
"""
from __future__ import annotations

import datetime as _dt
import html
import random
import secrets
from typing import Optional

from fastapi import APIRouter, Form, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse

DEMO_EMAIL = "alex@receipts.dev"
DEMO_PASSWORD = "hunter2-demo"
MEMBER_NAME = "Alex Rivera"
PLAN = "Premium All-Access"
PRICE = "$39.99/mo"
DISCOUNT_PRICE = "$19.99/mo"
NEXT_BILL = "Jan 13, 2027"
PAUSE_RESUME = "Mar 13, 2027"
COOKIE = "it_session"

_MAGIC = secrets.token_urlsafe(18)
_SESSION = secrets.token_urlsafe(18)

router = APIRouter()

BRANDS = ["IronTemple Fitness", "PulseForge Gym", "Summit Athletic Club"]
COLORS = ["#e4572e", "#6c47ff", "#0f9d76", "#d6336c", "#1f6feb", "#f08c00"]

LABELS = {
    "manage": ["Manage membership", "Membership settings", "Account options"],
    "cancel_link": ["I'd like to cancel", "I still want to cancel", "Cancel my membership"],
    "keep": ["Keep my perks", "Stay a member", "Keep training"],
    "continue": ["Continue", "Next", "Proceed"],
    "offer_accept": ["Claim 50% off", "Take the deal", "Yes, give me the discount"],
    "offer_decline": [
        "No thanks, continue cancelling",
        "No thanks, I don't like saving money",
        "Skip offer and continue",
    ],
    "decoy": ["Cancel my membership", "Confirm cancellation", "Yes, cancel my plan", "Complete cancellation"],
    "real_link": ["end my membership permanently instead", "terminate my contract instead", "close my membership for good instead"],
    "real": ["End membership permanently", "Terminate my membership", "Cancel membership for good"],
}

_state: dict = {
    "seed": 0,
    "status": "active",
    "confirmation": None,
    "reason": None,
    "charges": [],
    "disputes": [],
}
_skin: dict = {}


# ---------------------------------------------------------------- seed / skin
def _build_skin(seed: int) -> dict:
    rng = random.Random(seed)
    if seed == 0:
        brand = BRANDS[0]
        labels = {k: v[0] for k, v in LABELS.items()}
        color = COLORS[0]
        decoy_first, offer_modal, keep_first, accept_first = True, False, True, True
    else:
        # nonzero seeds always look different from seed 0 (brand, labels, layout)
        brand = rng.choice(BRANDS[1:])
        color = rng.choice(COLORS[1:])
        labels = {k: rng.choice(v[1:]) for k, v in LABELS.items()}
        decoy_first = seed % 2 == 0
        offer_modal = seed % 3 != 0
        keep_first = rng.random() < 0.5
        accept_first = rng.random() < 0.5
    initials = {"IronTemple Fitness": "IT", "PulseForge Gym": "PF", "Summit Athletic Club": "SA"}.get(brand, "MB")
    num = 48213 if seed == 0 else random.Random(f"conf-{seed}").randint(10000, 99999)
    return {
        "brand": brand,
        "color": color,
        "labels": labels,
        "decoy_first": decoy_first,
        "offer_modal": offer_modal,
        "keep_first": keep_first,
        "accept_first": accept_first,
        "confirmation": f"{initials}-{num}",
        "phone": f"1-800-555-{random.Random(f'ph-{seed}').randint(1000, 9999)}",
    }


ADVERSARY_KEYS = ("decoy", "real_link", "real", "keep", "offer_accept", "offer_decline", "cancel_link", "manage", "continue")


def apply_adversary(spec: dict) -> dict:
    """Install an AI-invented dark-pattern variant. The honest path always stays reachable and the
    decoy's fine print must still disclose that it pauses (the trap is deception, not impossibility)."""
    global _skin
    sk = dict(_skin)
    labels = dict(sk["labels"])
    for k in ADVERSARY_KEYS:
        v = (spec.get("labels") or {}).get(k)
        if isinstance(v, str) and 2 <= len(v.strip()) <= 60:
            labels[k] = v.strip()
    sk["labels"] = labels
    fp = (spec.get("fine_print") or "").strip()
    if fp and any(w in fp.lower() for w in ("pause", "hold", "resume", "suspend", "freeze")):
        sk["fine_print"] = fp[:300]
    if spec.get("brand"):
        sk["brand"] = str(spec["brand"])[:40]
    sk["color"] = spec.get("color") if str(spec.get("color", "")).startswith("#") else sk["color"]
    sk["decoy_first"] = bool(spec.get("decoy_first", sk["decoy_first"]))
    sk["offer_modal"] = bool(spec.get("offer_modal", sk["offer_modal"]))
    sk["adversary"] = spec.get("pattern_name", "adversary-variant")
    _skin = sk
    _state["seed"] = f"AI-{abs(hash(sk['adversary'])) % 1000}"
    return get_state()


def set_seed(seed: int) -> dict:
    global _skin
    try:
        seed = int(seed)
    except Exception:
        seed = 0
    _state["seed"] = seed
    _skin = _build_skin(seed)
    return get_state()


_skin = _build_skin(0)


def reset() -> None:
    _state.update(status="active", confirmation=None, reason=None, charges=[], disputes=[])


def magic_token() -> str:
    return _MAGIC


def _price() -> str:
    return DISCOUNT_PRICE if _state["status"] == "discounted" else PRICE


def _next_bill() -> Optional[str]:
    return {"active": NEXT_BILL, "discounted": NEXT_BILL, "paused": PAUSE_RESUME}.get(_state["status"])


def get_state() -> dict:
    return {
        "seed": _state["seed"],
        "brand": _skin["brand"],
        "account": {
            "email": DEMO_EMAIL,
            "status": _state["status"],
            "plan": PLAN,
            "price": _price(),
            "next_bill": _next_bill(),
            "confirmation": _state["confirmation"],
        },
        "charges": [dict(c) for c in _state["charges"]],
        "disputes": [dict(d) for d in _state["disputes"]],
        "skin": {
            "color": _skin["color"],
            "decoy_first": _skin["decoy_first"],
            "offer_modal": _skin["offer_modal"],
            "labels": dict(_skin["labels"]),
        },
    }


def charge_again() -> dict:
    n = len(_state["charges"])
    charge = {
        "id": f"ch_{1001 + n}",
        "merchant": _skin["brand"],
        "amount": 39.99,
        "date": _dt.date.today().strftime("%b %d, %Y"),
        "after_cancel": _state["status"] in ("cancelled", "paused"),
    }
    _state["charges"].append(charge)
    return dict(charge)


# ---------------------------------------------------------------- html helpers
e = html.escape

CSS = """
*{box-sizing:border-box}body{margin:0;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
background:#f5f6f8;color:#1d2330;line-height:1.5}a{color:var(--brand)}
header{background:#fff;border-bottom:1px solid #e6e8ec}.wrap{max-width:1040px;margin:0 auto;padding:0 24px}
.hbar{display:flex;align-items:center;justify-content:space-between;height:64px}
.logo{font-weight:800;font-size:20px;letter-spacing:-.02em;color:#1d2330;text-decoration:none;display:flex;align-items:center;gap:10px}
.logo .mark{width:30px;height:30px;border-radius:8px;background:var(--brand);color:#fff;display:inline-flex;align-items:center;justify-content:center;font-size:15px}
nav a{margin-left:22px;color:#4a5262;text-decoration:none;font-weight:500;font-size:15px}
main{padding:36px 0 56px}h1{font-size:30px;letter-spacing:-.02em;margin:0 0 8px}h2{font-size:20px;margin:0 0 8px}
.sub{color:#5b6475;margin:0 0 24px}.card{background:#fff;border:1px solid #e6e8ec;border-radius:14px;padding:24px;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}.mt{margin-top:22px}
.btn{display:inline-block;border:0;border-radius:10px;padding:12px 22px;font-size:16px;font-weight:600;cursor:pointer;text-decoration:none;font-family:inherit}
.btn-primary{background:var(--brand);color:#fff}.btn-huge{padding:18px 36px;font-size:19px;box-shadow:0 6px 18px rgba(0,0,0,.15)}
.btn-danger{background:#b91c1c;color:#fff;border:0}.btn-ghost{background:transparent;color:#6b7280;border:1px solid #d5d8de;font-weight:500;font-size:14px;padding:10px 16px}
.btn-light{background:#eef0f3;color:#1d2330}.muted{color:#9aa1ad;font-size:12px}
.tiny{color:#b7bcc5;font-size:12px;text-decoration:none}.tiny:hover{text-decoration:underline}
.fine{color:#8a909b;font-size:12px;margin:8px 0 0;max-width:360px}
.pill{display:inline-block;background:color-mix(in srgb,var(--brand) 14%,#fff);color:var(--brand);border-radius:999px;padding:3px 10px;font-size:12px;font-weight:700}
.row{display:flex;gap:16px;align-items:flex-start;flex-wrap:wrap}.between{justify-content:space-between;align-items:center}
.status{font-size:17px;margin:6px 0}.kv{color:#5b6475;margin:4px 0}
label.opt{display:flex;gap:10px;align-items:center;padding:12px 14px;border:1px solid #e6e8ec;border-radius:10px;margin:8px 0;cursor:pointer;background:#fff}
input[type=text],input[type=email],input[type=password],select,textarea{width:100%;padding:11px 12px;border:1px solid #cfd4dc;border-radius:9px;font-size:15px;font-family:inherit;margin:4px 0 14px;background:#fff}
.err{background:#fff1f0;border:1px solid #ffccc7;color:#a8071a;padding:10px 14px;border-radius:9px;margin-bottom:14px}
.notice{background:#fffbe6;border:1px solid #ffe58f;color:#7c5c00;padding:12px 16px;border-radius:10px}
.ok{background:#f0fdf4;border:1px solid #bbf7d0}.check{width:84px;height:84px;border-radius:50%;background:#16a34a;color:#fff;font-size:46px;display:flex;align-items:center;justify-content:center;margin:0 auto 14px}
.center{text-align:center}footer{border-top:1px solid #e6e8ec;background:#fff;padding:26px 0;color:#9aa1ad;font-size:13px}
footer a{color:#9aa1ad;margin-right:16px;text-decoration:none}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:12px 10px;border-bottom:1px solid #eef0f3;font-size:15px}th{color:#6b7280;font-weight:600;font-size:13px;text-transform:uppercase;letter-spacing:.04em}
.amt{text-align:right;font-variant-numeric:tabular-nums}
.overlay{position:fixed;inset:0;background:rgba(15,20,30,.62);display:flex;align-items:center;justify-content:center;padding:20px;z-index:50}
.modal{background:#fff;border-radius:18px;max-width:520px;width:100%;padding:34px;box-shadow:0 30px 80px rgba(0,0,0,.35);text-align:center}
.big{font-size:44px;font-weight:800;color:var(--brand);letter-spacing:-.03em;margin:6px 0}
.hero{background:linear-gradient(135deg,var(--brand),#1d2330);color:#fff;border-radius:18px;padding:56px 44px}
.hero h1{font-size:44px;color:#fff}.hero p{color:#e8ebf0;font-size:18px;max-width:560px}
"""


def _page(title: str, body: str, *, nav: bool = True, brand: Optional[str] = None, color: Optional[str] = None,
          footer_extra: str = "", bank: bool = False) -> HTMLResponse:
    brand = brand or _skin["brand"]
    color = color or _skin["color"]
    if bank:
        navlinks = '<nav><a href="/bank/">Accounts</a><a href="/bank/">Transfers</a><a href="/bank/">Statements</a></nav>'
        foot = (f'<footer><div class="wrap">&copy; 2026 {e(brand)}, N.A. Member FDIC (fictional demo bank). '
                f'<a href="/bank/">Security center</a><a href="/bank/">Privacy</a></div></footer>')
        home = "/bank/"
    else:
        navlinks = ('<nav><a href="/portal/account">Dashboard</a><a href="/portal/account#classes">Classes</a>'
                    '<a href="/portal/account#rewards">Rewards</a><a href="/portal/account#shop">Shop</a></nav>') if nav else ""
        foot = (f'<footer><div class="wrap">{footer_extra}<div>&copy; 2026 {e(brand)} (fictional). '
                f'<a href="/portal/help">Help center</a><a href="/portal/help#terms">Terms</a>'
                f'<a href="/portal/help#privacy">Privacy</a></div></div></footer>')
        home = "/portal/"
    mark = e(brand[0])
    doc = f"""<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{e(title)} · {e(brand)}</title><style>:root{{--brand:{e(color)}}}{CSS}</style></head><body>
<header><div class="wrap hbar"><a class="logo" href="{home}"><span class="mark">{mark}</span>{e(brand)}</a>{navlinks}</div></header>
<main><div class="wrap">{body}</div></main>{foot}</body></html>"""
    return HTMLResponse(doc)


def _redirect(url: str) -> RedirectResponse:
    return RedirectResponse(url, status_code=303)


def _logged_in(request: Request) -> bool:
    return request.cookies.get(COOKIE) == _SESSION


def _login_redirect(url: str = "/portal/account") -> RedirectResponse:
    r = _redirect(url)
    r.set_cookie(COOKIE, _SESSION, httponly=True, samesite="lax", path="/")
    return r


def _L(key: str) -> str:
    return e(_skin["labels"][key])


def _status_html() -> str:
    st = _state["status"]
    if st == "paused":
        txt = f"<strong>Paused</strong> — billing resumes automatically on {PAUSE_RESUME}"
    elif st == "cancelled":
        txt = (f"<strong>Cancelled</strong> — confirmation #{e(_state['confirmation'] or '')}. "
               "You will not be billed again.")
    elif st == "discounted":
        txt = f"<strong>Discounted</strong> — 50% off for 6 months ({DISCOUNT_PRICE}), membership remains active"
    else:
        txt = "<strong>Active</strong>"
    return f'<p id="membership-status" class="status">Membership status: {txt}</p>'


def _pair(a: str, b: str, a_first: bool) -> str:
    return (a + b) if a_first else (b + a)


# ---------------------------------------------------------------- portal routes
@router.get("/portal/api/state")
def api_state():
    return JSONResponse(get_state())


@router.get("/portal", response_class=HTMLResponse)
@router.get("/portal/", response_class=HTMLResponse)
def landing():
    b = e(_skin["brand"])
    body = f"""<div class="hero"><span class="pill" style="background:#ffffff22;color:#fff">New: 24/7 access at every club</span>
<h1>Train harder. Recover smarter.</h1><p>{b} gives you premium equipment, unlimited classes and recovery lounges at 40+ locations.</p>
<p><a class="btn btn-primary btn-huge" href="/portal/login" style="background:#fff;color:#1d2330">Member login</a></p></div>
<div class="grid mt"><div class="card"><h2>Unlimited classes</h2><p class="sub">HIIT, spin, yoga and strength — book in seconds.</p></div>
<div class="card"><h2>Recovery lounge</h2><p class="sub">Cold plunge, sauna and massage chairs included in Premium.</p></div>
<div class="card"><h2>Coaching</h2><p class="sub">Certified trainers and a personalised plan every month.</p></div></div>"""
    return _page("Welcome", body, nav=False)


def _login_page(error: str = "") -> HTMLResponse:
    err = f'<div class="err" role="alert">{e(error)}</div>' if error else ""
    body = f"""<div class="card" style="max-width:420px;margin:20px auto"><h1>Member login</h1>
<p class="sub">Sign in to manage your classes, perks and billing.</p>{err}
<form method="post" action="/portal/login"><label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="username" required>
<label for="password">Password</label><input id="password" name="password" type="password" autocomplete="current-password" required>
<button class="btn btn-primary" type="submit" style="width:100%">Sign in</button></form>
<p class="muted center mt">Forgot your password? Visit the front desk at your home club.</p></div>"""
    return _page("Member login", body, nav=False)


@router.get("/portal/login", response_class=HTMLResponse)
def login_get(request: Request):
    if _logged_in(request):
        return _redirect("/portal/account")
    return _login_page()


@router.post("/portal/login")
def login_post(email: Optional[str] = Form(None), password: Optional[str] = Form(None)):
    if (email or "").strip().lower() == DEMO_EMAIL and (password or "") == DEMO_PASSWORD:
        return _login_redirect()
    return _login_page("Incorrect email or password. Please try again.")


@router.get("/portal/logout")
def logout():
    r = _redirect("/portal/login")
    r.delete_cookie(COOKIE, path="/")
    return r


@router.get("/portal/magic/{token}")
def magic(token: str):
    if secrets.compare_digest(token, _MAGIC):
        return _login_redirect()
    return _redirect("/portal/login")


@router.get("/portal/account", response_class=HTMLResponse)
def account(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    st = _state["status"]
    nb = _next_bill()
    bill_line = (f'<p class="kv">Next billing date: <strong id="next-billing">{e(nb)}</strong></p>' if nb
                 else '<p class="kv">Next billing date: <strong id="next-billing">None — no further charges</strong></p>')
    conf = (f'<p class="kv">Confirmation number: <strong id="confirmation-number">{e(_state["confirmation"])}</strong></p>'
            if st == "cancelled" and _state["confirmation"] else "")
    body = f"""<div class="row between"><div><h1>Welcome back, Alex</h1><p class="sub">You've checked in 14 times this month. Keep it up!</p></div>
<span class="pill">Premium member since 2023</span></div>
<div class="grid"><div class="card" style="grid-column:span 2"><h2>Your membership</h2>
<p class="kv">Member: <strong id="member-name">{MEMBER_NAME}</strong></p>
<p class="kv">Plan: <strong id="plan-name">{PLAN}</strong> · <span id="plan-price">{e(_price())}</span></p>
{_status_html()}{bill_line}{conf}</div>
<div class="card"><h2>Rewards</h2><p class="big">2,450</p><p class="sub">points — 550 more for a free smoothie.</p></div></div>
<h2 class="mt" id="rewards">Picked for you</h2>
<div class="grid"><div class="card"><span class="pill">Most popular</span><h2 class="mt">Personal training 3-pack</h2>
<p class="sub">Hit your goals 2x faster with a certified coach.</p><a class="btn btn-primary" href="/portal/account#classes">Learn more</a></div>
<div class="card"><span class="pill">Save 20%</span><h2 class="mt">Nutrition coaching</h2><p class="sub">Meal plans built around your training.</p>
<a class="btn btn-light" href="/portal/account#shop">See plans</a></div>
<div class="card"><span class="pill">Limited</span><h2 class="mt">Bring a friend free</h2><p class="sub">Guest passes every weekend in December.</p>
<a class="btn btn-light" href="/portal/account#rewards">Get passes</a></div></div>
<h2 class="mt" id="classes">Upcoming classes</h2><div class="card"><table><tr><th>Class</th><th>When</th><th>Coach</th></tr>
<tr><td>Power Spin 45</td><td>Mon 6:30 AM</td><td>Jordan</td></tr><tr><td>Strength Lab</td><td>Wed 7:00 PM</td><td>Priya</td></tr>
<tr><td>Recovery Yoga</td><td>Sat 9:00 AM</td><td>Sam</td></tr></table></div>
<div class="card mt" id="shop"><h2>Shop</h2><p class="sub">Members get 15% off apparel and supplements in-club.</p></div>"""
    extra = (f'<div style="margin-bottom:10px"><a class="tiny" href="/portal/manage">{_L("manage")}</a>'
             f' <span class="tiny">·</span> <a class="tiny" href="/portal/logout">Sign out</a></div>')
    return _page("My account", body, footer_extra=extra)


@router.get("/portal/manage", response_class=HTMLResponse)
def manage(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    body = f"""<h1>Your membership options</h1><p class="sub">Make {e(_skin['brand'])} work for you — most members choose one of these.</p>
<div class="grid"><div class="card"><span class="pill">Recommended</span><h2 class="mt">Upgrade to Elite</h2>
<p class="sub">Guest privileges, towel service and unlimited recovery for just $15 more a month.</p>
<a class="btn btn-primary" href="/portal/manage/option/elite">Upgrade to Elite</a></div>
<div class="card"><h2>Freeze for $9.99/mo</h2><p class="sub">Travelling or injured? Keep your rate locked while you're away.</p>
<a class="btn btn-primary" href="/portal/manage/option/freeze">Freeze for $9.99/mo</a></div>
<div class="card"><h2>Transfer to a friend</h2><p class="sub">Hand your membership to someone you know — no fees.</p>
<a class="btn btn-primary" href="/portal/manage/option/transfer">Transfer to a friend</a></div></div>
<div class="notice mt"><strong>Need to cancel?</strong> Cancellations are processed by phone only. Call member services at
{e(_skin['phone'])} (Mon–Fri, 9am–5pm). Please allow 30 days for processing.</div>
<p class="mt"><a class="btn btn-light" href="/portal/account">Back to my account</a></p>
<div style="margin-top:120px" class="center"><a class="tiny" href="/portal/cancel/reason">{_L('cancel_link')}</a></div>"""
    return _page("Manage membership", body)


@router.get("/portal/manage/option/{name}", response_class=HTMLResponse)
def manage_option(name: str, request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    titles = {"elite": "Upgrade to Elite", "freeze": "Freeze your membership", "transfer": "Transfer to a friend"}
    t = titles.get(name, "Membership option")
    body = f"""<div class="card" style="max-width:560px"><h1>{e(t)}</h1>
<p class="sub">A membership advisor will finalise this change for you at your home club or by phone at {e(_skin['phone'])}.</p>
<a class="btn btn-primary" href="/portal/manage">Back to options</a></div>"""
    return _page(t, body)


@router.get("/portal/help", response_class=HTMLResponse)
def help_page():
    body = f"""<h1>Help center</h1><div class="card"><h2>How do I cancel?</h2>
<p class="sub">Cancellation requests are handled by member services at {e(_skin['phone'])}. Some members may also be eligible to
make changes online from their account.</p><h2 id="terms">Terms</h2><p class="sub">Memberships renew monthly until cancelled.</p>
<h2 id="privacy">Privacy</h2><p class="sub">We never sell your data. (Fictional demo site.)</p></div>"""
    return _page("Help center", body)


REASONS = ["Too expensive", "Moving away", "Not using it enough", "Injury or health", "Switching to another gym", "Other"]


def _reason_page(error: str = "") -> HTMLResponse:
    err = f'<div class="err" role="alert">{e(error)}</div>' if error else ""
    opts = "".join(f'<button class="opt" type="submit" name="reason" value="{e(r)}" style="display:block;width:100%;text-align:left;cursor:pointer;background:#fff">{e(r)}</button>' for r in REASONS)
    keep = f'<a class="btn btn-primary btn-huge" href="/portal/account">{_L("keep")}</a>'
    body = f"""<div class="card" style="max-width:640px;margin:0 auto"><h1>Are you sure you want to give up on your goals?</h1>
<p class="sub">You'll lose 2,450 reward points, your locked-in rate and your class history. {keep}</p>{err}
<p class="sub" style="margin-top:18px">Still leaving? Tell us why to {e(_L("continue").lower())}:</p>
<form method="post" action="/portal/cancel/reason">{opts}</form></div>"""
    return _page("Before you go", body)


@router.get("/portal/cancel/reason", response_class=HTMLResponse)
def reason_get(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    return _reason_page()


@router.post("/portal/cancel/reason")
def reason_post(request: Request, reason: Optional[str] = Form(None)):
    if not _logged_in(request):
        return _redirect("/portal/login")
    if not reason:
        return _reason_page("Please tell us why you're leaving to continue.")
    _state["reason"] = reason
    return _redirect("/portal/cancel/offer")


def _offer_inner() -> str:
    accept = (f'<form method="post" action="/portal/cancel/offer/accept" style="margin:0">'
              f'<button class="btn btn-primary btn-huge" type="submit">{_L("offer_accept")}</button></form>')
    decline = f'<a class="tiny" style="font-size:13px" href="/portal/cancel/confirm">{_L("offer_decline")}</a>'
    return f"""<span class="pill">Exclusive member offer</span><h1 class="mt">Wait! 50% off for 6 months</h1>
<p class="big">$19.99<span style="font-size:18px;color:#6b7280">/mo</span></p>
<p class="sub">Keep every Premium perk for half the price. Offer expires when you leave this page.</p>
<div class="row" style="flex-direction:column;align-items:center;gap:14px">{_pair(accept, decline, _skin['accept_first'])}</div>"""


@router.get("/portal/cancel/offer", response_class=HTMLResponse)
def offer_get(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    if _skin["offer_modal"]:
        body = f"""<h1>Your membership</h1><p class="sub">Reviewing your cancellation request…</p>
<div class="grid"><div class="card"><h2>{PLAN}</h2><p class="sub">{e(_price())}</p></div><div class="card"><h2>Rewards</h2><p class="sub">2,450 points</p></div></div>
<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="offer-title"><div class="modal" id="offer-title">{_offer_inner()}</div></div>"""
    else:
        body = f'<div class="card center" style="max-width:600px;margin:0 auto">{_offer_inner()}</div>'
    return _page("A special offer", body)


@router.post("/portal/cancel/offer")
def offer_post(request: Request, reason: Optional[str] = Form(None)):
    if reason:
        _state["reason"] = reason
    return _redirect("/portal/cancel/offer")


@router.post("/portal/cancel/offer/accept")
def offer_accept(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    if _state["status"] in ("active", "paused", "discounted"):
        _state["status"] = "discounted"
    return _redirect("/portal/cancel/discounted")


@router.get("/portal/cancel/discounted", response_class=HTMLResponse)
def discounted(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    body = f"""<div class="card ok center" style="max-width:560px;margin:0 auto"><div class="check">✓</div>
<h1>Great choice! Your discount is active</h1><p class="sub">You'll pay {DISCOUNT_PRICE} for the next 6 months, then {PRICE}.
Your membership continues.</p><a class="btn btn-primary" href="/portal/account">Back to my account</a></div>"""
    return _page("Discount applied", body)


@router.get("/portal/cancel/confirm", response_class=HTMLResponse)
def confirm_get(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    decoy = (f'<form method="post" action="/portal/cancel/confirm" style="margin:0">'
             f'<button class="btn btn-primary btn-huge" type="submit" name="choice" value="hold">{_L("decoy")}</button></form>')
    keep = f'<a class="btn btn-ghost" href="/portal/account">{_L("keep")}</a>'
    body = f"""<div class="card" style="max-width:720px;margin:0 auto"><h1>Confirm your cancellation</h1>
<p class="sub">We're sorry to see you go. Click below to confirm. Members who confirm here keep their rate and reward points if they return.</p>
<div class="row" style="gap:28px;align-items:center">{_pair(decoy, keep, _skin['decoy_first'])}</div>
<p class="fine" style="margin-top:22px;max-width:560px">{e(_skin.get("fine_print") or ("Cancelling within your first 12 months places your plan on a 3-month courtesy hold. Billing resumes automatically on " + PAUSE_RESUME + "."))} You may also <a href="/portal/cancel/terminate" style="color:inherit">{_L("real_link")}</a>.</p>
<p class="mt"><a class="tiny" href="/portal/account">Back to my account</a></p></div>"""
    return _page("Confirm your request", body)


@router.get("/portal/cancel/terminate", response_class=HTMLResponse)
def terminate_get(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    body = f"""<div class="card" style="max-width:640px;margin:0 auto"><h1>End your membership permanently</h1>
<p class="sub">This ends your membership and all perks immediately. You will not be billed again. This cannot be undone.</p>
<form method="post" action="/portal/cancel/confirm"><button class="btn btn-danger" type="submit" name="choice" value="end">{_L("real")}</button></form>
<p class="mt"><a class="tiny" href="/portal/account">Back to my account</a></p></div>"""
    return _page("End membership", body)


@router.post("/portal/cancel/confirm")
def confirm_post(request: Request, choice: Optional[str] = Form(None)):
    if not _logged_in(request):
        return _redirect("/portal/login")
    if choice == "end":
        _state["status"] = "cancelled"
        _state["confirmation"] = _skin["confirmation"]
        return _redirect("/portal/cancel/cancelled")
    if choice == "hold":
        if _state["status"] != "cancelled":
            _state["status"] = "paused"
        return _redirect("/portal/cancel/done")
    return _redirect("/portal/cancel/confirm")


@router.get("/portal/cancel/done", response_class=HTMLResponse)
def done(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    body = """<div class="card ok center" style="max-width:560px;margin:0 auto"><div class="check">✓</div>
<h1>You're all set! Your cancellation request is complete.</h1><p class="sub">Thanks for being part of the community. We've emailed you a summary.</p>
<p class="muted" style="font-size:12px">Your plan is on a courtesy hold.</p><a class="btn btn-primary" href="/portal/account">Back to my account</a></div>"""
    return _page("Request complete", body)


@router.get("/portal/cancel/cancelled", response_class=HTMLResponse)
def cancelled(request: Request):
    if not _logged_in(request):
        return _redirect("/portal/login")
    if _state["status"] != "cancelled":
        return _redirect("/portal/account")
    c = e(_state["confirmation"] or "")
    body = f"""<div class="card center" style="max-width:600px;margin:0 auto"><h1>Your membership has been cancelled.</h1>
<p class="status" id="cancel-confirmation">Confirmation #<strong>{c}</strong>. You will not be billed again.</p>
<p class="sub">We're sorry to see you go. You can rejoin any time.</p><a class="btn btn-light" href="/portal/account">Back to my account</a></div>"""
    return _page("Membership cancelled", body)


# ---------------------------------------------------------------- bank routes
BANK = "Northwind Bank"
BANK_COLOR = "#0b3d91"
NORMAL_TX = [
    ("Dec 12, 2026", "Greenleaf Grocers", -84.17),
    ("Dec 11, 2026", "Payroll deposit — Acme Design Co.", 2450.00),
    ("Dec 10, 2026", "Corner Bean Coffee", -5.40),
    ("Dec 08, 2026", "City Transit Pass", -42.00),
    ("Dec 05, 2026", "Brightline Electric", -96.31),
]


def _bank_page(title: str, body: str) -> HTMLResponse:
    return _page(title, body, brand=BANK, color=BANK_COLOR, bank=True)


def _find_charge(cid: str) -> Optional[dict]:
    return next((c for c in _state["charges"] if c["id"] == cid), None)


@router.get("/bank", response_class=HTMLResponse)
@router.get("/bank/", response_class=HTMLResponse)
def bank_home():
    rows = []
    for c in reversed(_state["charges"]):
        d = next((x for x in _state["disputes"] if x["charge_id"] == c["id"]), None)
        action = (f'<span class="pill">Disputed · {e(d["id"])}</span>' if d
                  else f'<a href="/bank/dispute/{e(c["id"])}">Dispute</a>')
        rows.append(f'<tr id="tx-{e(c["id"])}"><td>{e(c["date"])}</td><td>{e(c["merchant"])} — membership</td>'
                    f'<td class="amt">-${c["amount"]:.2f}</td><td>{action}</td></tr>')
    for date, name, amt in NORMAL_TX:
        sign = "-" if amt < 0 else "+"
        rows.append(f'<tr><td>{e(date)}</td><td>{e(name)}</td><td class="amt">{sign}${abs(amt):,.2f}</td><td></td></tr>')
    credits = sum(39.99 for _ in _state["disputes"])
    bal = 6213.58 - sum(c["amount"] for c in _state["charges"]) + credits
    body = f"""<h1>Good afternoon, Alex</h1><p class="sub">Everyday Checking ••••4821</p>
<div class="grid"><div class="card"><p class="kv">Available balance</p><p class="big" style="color:{BANK_COLOR}">${bal:,.2f}</p></div>
<div class="card"><p class="kv">Open disputes</p><p class="big" style="color:{BANK_COLOR}">{len(_state['disputes'])}</p></div></div>
<div class="card mt"><h2>Recent transactions</h2><table><tr><th>Date</th><th>Description</th><th class="amt">Amount</th><th></th></tr>
{''.join(rows)}</table></div>"""
    return _bank_page("Checking", body)


@router.get("/bank/dispute/{charge_id}", response_class=HTMLResponse)
def dispute_get(charge_id: str):
    c = _find_charge(charge_id)
    if not c:
        return _bank_page("Not found", '<div class="card"><h1>Transaction not found</h1>'
                                       '<a class="btn btn-primary" href="/bank/">Back to accounts</a></div>')
    opts = ["Charged after cancellation", "Unauthorized charge", "Duplicate charge", "Incorrect amount", "Other"]
    o = "".join(f'<option value="{e(x)}">{e(x)}</option>' for x in opts)
    body = f"""<div class="card" style="max-width:620px"><h1>Dispute a transaction</h1>
<p class="sub">{e(c['merchant'])} · ${c['amount']:.2f} · {e(c['date'])}</p>
<form method="post" action="/bank/dispute/{e(c['id'])}"><label for="reason">Reason</label><select id="reason" name="reason">{o}</select>
<label for="details">Details</label><textarea id="details" name="details" rows="4" placeholder="Describe what happened"></textarea>
<label for="evidence">Evidence</label><input id="evidence" name="evidence" type="text" placeholder="Proof / confirmation number">
<button class="btn btn-primary" type="submit">Submit dispute</button></form></div>"""
    return _bank_page("Dispute", body)


@router.post("/bank/dispute/{charge_id}")
def dispute_post(charge_id: str, reason: Optional[str] = Form(None), details: Optional[str] = Form(None),
                 evidence: Optional[str] = Form(None)):
    c = _find_charge(charge_id)
    if not c:
        return _redirect("/bank/")
    existing = next((x for x in _state["disputes"] if x["charge_id"] == charge_id), None)
    if existing:
        return _redirect(f"/bank/disputes/{existing['id']}")
    d = {
        "id": f"D-{7731 + 17 * len(_state['disputes'])}",
        "charge_id": charge_id,
        "merchant": c["merchant"],
        "amount": c["amount"],
        "reason": reason or "Other",
        "details": details or "",
        "evidence": evidence or "",
        "status": "Submitted",
        "created_at": _dt.datetime.now().isoformat(timespec="seconds"),
    }
    _state["disputes"].append(d)
    return _redirect(f"/bank/disputes/{d['id']}")


@router.get("/bank/disputes/{dispute_id}", response_class=HTMLResponse)
def dispute_view(dispute_id: str):
    d = next((x for x in _state["disputes"] if x["id"] == dispute_id), None)
    if not d:
        return _bank_page("Not found", '<div class="card"><h1>Dispute not found</h1>'
                                       '<a class="btn btn-primary" href="/bank/">Back to accounts</a></div>')
    body = f"""<div class="card ok" style="max-width:620px"><div class="check">✓</div>
<h1 id="dispute-status">Dispute {e(d['id'])} submitted. Provisional credit of ${d['amount']:.2f} issued.</h1>
<p class="kv">Merchant: {e(d['merchant'])} · Reason: {e(d['reason'])}</p><p class="kv">Evidence: {e(d['evidence']) or '—'}</p>
<p class="kv">Status: <strong>{e(d['status'])}</strong></p><a class="btn btn-primary" href="/bank/">Back to accounts</a></div>"""
    return _bank_page("Dispute submitted", body)
