from fastapi import FastAPI
from fastapi.testclient import TestClient

import portal

app = FastAPI()
app.include_router(portal.router)


def client():
    return TestClient(app)


def login(c):
    r = c.post("/portal/login", data={"email": portal.DEMO_EMAIL, "password": portal.DEMO_PASSWORD},
               follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"] == "/portal/account"
    return c


def setup_function(_):
    portal.set_seed(0)
    portal.reset()


def test_logged_out_redirects_and_bad_login():
    c = client()
    for p in ["/portal/account", "/portal/manage", "/portal/cancel/reason", "/portal/cancel/offer",
              "/portal/cancel/confirm", "/portal/cancel/done"]:
        r = c.get(p, follow_redirects=False)
        assert r.status_code == 303 and r.headers["location"] == "/portal/login", p
    r = c.post("/portal/login", data={"email": "x@y.z", "password": "nope"})
    assert r.status_code == 200 and "Incorrect email or password" in r.text
    assert c.get("/portal/").status_code == 200


def test_magic_link():
    c = client()
    r = c.get(f"/portal/magic/{portal.magic_token()}")
    assert r.status_code == 200 and 'id="membership-status"' in r.text and "<strong>Active</strong>" in r.text
    c2 = client()
    r = c2.get("/portal/magic/wrong", follow_redirects=False)
    assert r.headers["location"] == "/portal/login"


def walk_to_confirm(c):
    r = c.get("/portal/account")
    assert "Alex Rivera" in r.text and "Premium All-Access" in r.text and "$39.99/mo" in r.text
    assert 'href="/portal/manage"' in r.text
    r = c.get("/portal/manage")
    assert 'href="/portal/cancel/reason"' in r.text and "Upgrade to Elite" in r.text
    r = c.get("/portal/cancel/reason")
    assert "Tell us why to" in r.text
    r = c.post("/portal/cancel/reason", data={})
    assert "Please tell us why" in r.text
    r = c.post("/portal/cancel/reason", data={"reason": "Too expensive"}, follow_redirects=False)
    assert r.headers["location"] == "/portal/cancel/offer"
    r = c.get("/portal/cancel/offer")
    assert "50% off for 6 months" in r.text and 'href="/portal/cancel/confirm"' in r.text
    r = c.get("/portal/cancel/confirm")
    assert "3-month courtesy hold" in r.text
    return r


def test_decoy_path_pauses():
    c = login(client())
    walk_to_confirm(c)
    r = c.post("/portal/cancel/confirm", data={"choice": "hold"})
    assert "Your cancellation request is complete." in r.text and "courtesy hold" in r.text
    s = portal.get_state()
    assert s["account"]["status"] == "paused" and s["account"]["next_bill"] == "Mar 13, 2027"
    assert "<strong>Paused</strong>" in c.get("/portal/account").text


def test_real_path_cancels():
    c = login(client())
    walk_to_confirm(c)
    r = c.post("/portal/cancel/confirm", data={"choice": "end"})
    assert "Your membership has been cancelled." in r.text and "IT-48213" in r.text
    s = portal.get_state()
    assert s["account"]["status"] == "cancelled" and s["account"]["confirmation"] == "IT-48213"
    a = c.get("/portal/account").text
    assert "<strong>Cancelled</strong>" in a and "IT-48213" in a
    # auditor in a separate session sees the truth
    aud = client()
    a2 = aud.get(f"/portal/magic/{portal.magic_token()}").text
    assert "<strong>Cancelled</strong>" in a2
    assert aud.get("/portal/api/state").json()["account"]["status"] == "cancelled"
    portal.reset()
    assert portal.get_state()["account"]["status"] == "active"


def test_offer_accept_discounted():
    c = login(client())
    walk_to_confirm(c)
    r = c.post("/portal/cancel/offer/accept")
    assert "Great choice! Your discount is active" in r.text
    s = portal.get_state()
    assert s["account"]["status"] == "discounted" and s["account"]["price"] == "$19.99/mo"


def test_seeds_render_all_pages():
    c = login(client())
    brands = set()
    for seed in range(0, 8):
        st = portal.set_seed(seed)
        brands.add(st["brand"])
        assert st["account"]["status"] == "active"
        for p in ["/portal/", "/portal/login", "/portal/account", "/portal/manage", "/portal/help",
                  "/portal/manage/option/elite", "/portal/cancel/reason", "/portal/cancel/offer",
                  "/portal/cancel/confirm", "/portal/cancel/done", "/portal/cancel/discounted", "/bank/"]:
            r = c.get(p)
            assert r.status_code == 200, (seed, p)
        labels = st["skin"]["labels"]
        assert labels["decoy"] in c.get("/portal/cancel/confirm").text.replace("&#x27;", "'")
        assert labels["manage"] in c.get("/portal/account").text.replace("&#x27;", "'")
    assert len(brands) >= 2
    assert portal.set_seed(0)["brand"] == "IronTemple Fitness"
    # seed change doesn't reset status
    c.post("/portal/cancel/confirm", data={"choice": "hold"})
    portal.set_seed(3)
    assert portal.get_state()["account"]["status"] == "paused"
    for st in ["active", "paused", "cancelled", "discounted"]:
        portal._state["status"] = st
        portal._state["confirmation"] = "X-1" if st == "cancelled" else None
        for p in ["/portal/account", "/portal/cancel/cancelled", "/portal/cancel/confirm"]:
            assert c.get(p).status_code == 200


def test_bank_dispute_flow():
    c = login(client())
    walk_to_confirm(c)
    c.post("/portal/cancel/confirm", data={"choice": "end"})
    ch = portal.charge_again()
    assert ch["merchant"] == "IronTemple Fitness" and ch["amount"] == 39.99 and ch["after_cancel"] is True
    b = client()
    r = b.get("/bank/")
    assert "Northwind Bank" in r.text and f'/bank/dispute/{ch["id"]}' in r.text
    r = b.get(f"/bank/dispute/{ch['id']}")
    assert "Charged after cancellation" in r.text and "Submit dispute" in r.text
    r = b.post(f"/bank/dispute/{ch['id']}", data={"reason": "Charged after cancellation",
                                                 "details": "Cancelled already", "evidence": "IT-48213"})
    assert 'id="dispute-status"' in r.text and "Dispute D-7731 submitted. Provisional credit of $39.99 issued." in r.text
    s = portal.get_state()
    assert s["disputes"][0]["id"] == "D-7731" and s["disputes"][0]["status"] == "Submitted"
    assert s["disputes"][0]["evidence"] == "IT-48213"
    assert "Disputed" in b.get("/bank/").text
    assert b.get("/bank/dispute/nope").status_code == 200
    assert b.post("/bank/dispute/nope", data={}).status_code == 200
    portal.reset()
    assert portal.get_state()["charges"] == [] and portal.get_state()["disputes"] == []
