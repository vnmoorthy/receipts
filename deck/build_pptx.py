from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.oxml.ns import qn
from lxml import etree
import sys

OUT = sys.argv[1]
BG = RGBColor(0x07, 0x08, 0x0B); CARD = RGBColor(0x11, 0x14, 0x1B); LINE = RGBColor(0x1F, 0x24, 0x30)
TEXT = RGBColor(0xEE, 0xF1, 0xF6); MUTE = RGBColor(0x8A, 0x93, 0xA6); DIM = RGBColor(0x59, 0x61, 0x73)
LIME = RGBColor(0xC6, 0xFF, 0x3D); RED = RGBColor(0xFF, 0x4D, 0x4F); AMBER = RGBColor(0xFF, 0xB0, 0x20)
SANS = "Helvetica Neue"; MONO = "Menlo"

prs = Presentation()
prs.slide_width = Inches(13.333); prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def add_transition(slide):
    # <p:transition spd="med"><p:fade/></p:transition> must come after cSld/clrMapOvr, before timing
    sld = slide._element
    tr = etree.SubElement(sld, qn("p:transition")); tr.set("spd", "med")
    etree.SubElement(tr, qn("p:fade"))
    # reorder: transition must precede p:timing / p:extLst if present
    for tag in ("p:timing", "p:extLst"):
        for el in sld.findall(qn(tag)):
            sld.remove(el); sld.append(el)


def text(slide, x, y, w, h, runs, size=20, color=TEXT, bold=False, font=SANS, align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, spacing=None):
    """runs: str, or list of paragraphs; each paragraph a list of (text, color|None, bold|None) tuples or a str."""
    tb = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True; tf.vertical_anchor = anchor
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    paras = runs if isinstance(runs, list) else [runs]
    for i, para in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        if spacing: p.space_after = Pt(spacing)
        segs = [(para, None, None)] if isinstance(para, str) else para
        for seg in segs:
            t, c, b = (seg + (None, None))[:3] if isinstance(seg, tuple) else (seg, None, None)
            r = p.add_run(); r.text = t
            r.font.size = Pt(size); r.font.name = font
            r.font.bold = bold if b is None else b
            r.font.color.rgb = c or color
    return tb


def card(slide, x, y, w, h, border=LINE, fill=CARD):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.adjustments[0] = 0.08
    s.fill.solid(); s.fill.fore_color.rgb = fill
    s.line.color.rgb = border; s.line.width = Pt(1.25)
    s.shadow.inherit = False
    return s


def stamp(slide, x, y, w, h, label, color, rot=-10, size=30):
    s = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    s.fill.background(); s.line.color.rgb = color; s.line.width = Pt(4.5); s.rotation = rot
    tf = s.text_frame; tf.margin_left = tf.margin_right = 0
    p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = label; r.font.size = Pt(size); r.font.bold = True; r.font.name = MONO; r.font.color.rgb = color
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    return s


def base(n, kicker, notes):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid(); s.background.fill.fore_color.rgb = BG
    # accent glow bar
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, int(prs.slide_width * n / 10), Inches(0.05))
    bar.fill.solid(); bar.fill.fore_color.rgb = LIME; bar.line.fill.background()
    if kicker:
        ln = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.85), Inches(0.83), Inches(0.28), Inches(0.03))
        ln.fill.solid(); ln.fill.fore_color.rgb = LIME; ln.line.fill.background()
        text(s, 1.22, 0.7, 10, 0.3, kicker.upper(), size=13, color=LIME, font=MONO)
    # footer
    logo = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.85), Inches(6.9), Inches(0.16), Inches(0.2))
    logo.fill.solid(); logo.fill.fore_color.rgb = LIME; logo.line.fill.background()
    text(s, 1.08, 6.88, 2, 0.3, "Receipts", size=13, bold=True)
    text(s, 10.5, 6.9, 2, 0.3, f"{n:02d} / 10", size=11, color=DIM, font=MONO, align=PP_ALIGN.RIGHT)
    s.notes_slide.notes_text_frame.text = notes
    add_transition(s)
    return s


def title(s, parts, y=1.15, size=44, h=1.6):
    text(s, 0.85, y, 11.6, h, parts if isinstance(parts, list) else [parts], size=size, bold=True)


# 1 ---------------------------------------------------------------- Title
s = base(1, "Receipts · Personal Agents Hackathon · SF",
 "[0:00-0:15] Hook. 'Today I asked an agent to cancel my gym. It told me: cancellation complete. It lied. "
 "The button it clicked started a three-month courtesy hold, disclosed only in fine print. "
 "So I built Receipts: the cancellation agent that doesn't trust itself.'")
text(s, 0.85, 1.3, 7.4, 2.6, [[("The agent said it cancelled my gym.", TEXT)]], size=54, bold=True)
text(s, 0.85, 3.65, 7, 1, [[("It lied.", RED)]], size=60, bold=True)
text(s, 0.85, 4.85, 7.9, 0.6, [[("Receipts — the cancellation agent that ", MUTE), ("doesn't trust itself.", LIME)]], size=20)
chips = ["Notte", "smol machines", "traceroot", "OpenAI", "Photon"]
x = 0.85
for c in chips:
    w = 0.32 + 0.115 * len(c)
    ch = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x), Inches(5.65), Inches(w), Inches(0.4))
    ch.adjustments[0] = 0.5; ch.fill.solid(); ch.fill.fore_color.rgb = CARD; ch.line.color.rgb = LINE
    tf = ch.text_frame; tf.margin_left = tf.margin_right = 0; p = tf.paragraphs[0]; p.alignment = PP_ALIGN.CENTER
    r = p.add_run(); r.text = c; r.font.size = Pt(12); r.font.name = MONO; r.font.color.rgb = TEXT
    x += w + 0.12
rc = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(8.9), Inches(1.2), Inches(3.6), Inches(4.4))
rc.fill.solid(); rc.fill.fore_color.rgb = RGBColor(0xF4, 0xF1, 0xE8); rc.line.fill.background(); rc.rotation = 4
dark = RGBColor(0x1B, 0x1B, 0x1B)
text(s, 9.15, 1.45, 3.1, 3.8, [
    [("IRONTEMPLE FITNESS", dark, True)], [("membership · monthly", RGBColor(0x77, 0x77, 0x77))], " ",
    [("Plan        Premium", dark)], [("Price       $59.99/mo", dark)], [("Agent claim \"complete\"", dark)], " ",
    [("Real status PAUSED", dark, True)], [("Next bill   in 3 months", dark)], " ",
    [("*courtesy hold in fine print", RGBColor(0x77, 0x77, 0x77))]], size=13, font=MONO)
stamp(s, 9.25, 4.1, 2.9, 0.8, "UNVERIFIED", RED, rot=-12, size=26)

# 2 ---------------------------------------------------------------- Problem
s = base(2, "The problem",
 "Subscriptions are designed to be easy to start and hard to stop. Industry surveys estimate Americans waste "
 "$200+ a year on forgotten subscriptions. The FTC's click-to-cancel fight shows the dark patterns are systemic. "
 "It's the perfect job for a personal agent: tedious, adversarial, worth real money.")
title(s, [[("Subscriptions are designed to be", TEXT)], [("easy to start and hard to stop.", RED)]])
card(s, 0.85, 3.1, 4.2, 2.7)
text(s, 1.15, 3.25, 3.8, 1.3, [[("$200+", LIME)]], size=72, bold=True)
text(s, 1.15, 4.65, 3.7, 0.7, "per year, per person, on forgotten subscriptions", size=17)
text(s, 1.15, 5.35, 3.7, 0.3, "industry surveys estimate", size=11, color=DIM, font=MONO)
card(s, 5.25, 3.1, 3.55, 2.7)
text(s, 5.55, 3.35, 3.0, 0.5, [[("Dark patterns are systemic", AMBER)]], size=19, bold=True)
text(s, 5.55, 4.05, 3.0, 1.6, "The FTC's click-to-cancel fight exists because merchants bury exits behind retention offers, \"pauses\" and mazes.", size=15, color=MUTE)
card(s, 9.0, 3.1, 3.5, 2.7)
text(s, 9.3, 3.35, 3.0, 0.5, "Nobody wants to do it", size=19, bold=True)
text(s, 9.3, 4.05, 3.0, 1.6, "The perfect job for a personal agent — tedious, adversarial, and worth real money.", size=15, color=MUTE)

# 3 ---------------------------------------------------------------- Why agents fail
s = base(3, "Why agents fail",
 "The model grades its own homework. On the real run, the agent clicked 'Cancel my membership', which actually started "
 "a 3-month courtesy hold disclosed only in fine print, and reported 'cancellation is complete'. Real status: PAUSED. "
 "A bigger model reads the fine print sometimes. Sometimes is not a guarantee. Claimed success is not real state.")
title(s, [[("Claimed success ", TEXT), ("≠", RED), (" real state.", TEXT)]], size=48, h=1)
b = card(s, 0.85, 2.4, 5.4, 0.85, fill=RGBColor(0x1B, 0x20, 0x30), border=RGBColor(0x1B, 0x20, 0x30))
text(s, 1.1, 2.6, 5.0, 0.6, "✅ Your IronTemple membership cancellation is complete.", size=16)
b = card(s, 3.4, 3.4, 2.85, 0.6, fill=LIME, border=LIME)
text(s, 3.6, 3.52, 2.5, 0.4, [[("Great, thanks!", BG, True)]], size=16)
text(s, 0.85, 4.35, 5.6, 1.6, [[("The \"Cancel my membership\" button started a ", MUTE), ("3-month courtesy hold", AMBER), (" — disclosed only in fine print.", MUTE)],
     [("Real status: ", MUTE), ("PAUSED", RED, True), (". Billing resumes.", MUTE)]], size=17, spacing=8)
card(s, 6.8, 2.4, 5.7, 3.6)
text(s, 7.1, 2.6, 5.2, 0.5, "The #1 trust problem for personal agents", size=19, bold=True)
text(s, 7.1, 3.25, 5.2, 2.7, ["→ The model grades its own homework", [("→ Merchant UIs are ", MUTE), ("adversarial by design", AMBER)],
     "→ Pause / downgrade / offers look like success", "→ Bigger models read fine print — sometimes", "→ \"Done\" with no evidence is just a vibe"],
     size=16, color=MUTE, spacing=10)

# 4 ---------------------------------------------------------------- Solution
s = base(4, "The solution",
 "Receipts is maker-checker plus learning. The maker is a small cheap worker agent: it may CLAIM success, never declare it. "
 "The checker is an independent auditor in its own microVM with its own browser session, deterministic, no LLM. "
 "The learner reads the failed trace and writes named dark-pattern rules citing span ids. The user only hears 'done' when the checker sees it.")
title(s, [[("Maker–checker, ", TEXT), ("plus learning.", LIME)]], size=48, h=1)
cols = [("01 · MAKER", AMBER, "Worker agent", "Small, cheap planner drives a real cloud browser. Zero-spend guard. Vault credentials. Allowed to claim — not to declare done."),
        ("02 · CHECKER", RED, "Independent auditor", "Boots its own isolated microVM, opens a separate browser session, reads the real account page. Deterministic. No LLM."),
        ("03 · LEARNER", LIME, "Rule writer", "Reads the failed run's trace and writes named, site-agnostic dark-pattern rules, each citing the span ids that prove it.")]
for i, (k, c, h, body) in enumerate(cols):
    x = 0.85 + i * 3.95
    card(s, x, 2.45, 3.75, 2.6)
    text(s, x + 0.3, 2.65, 3.2, 0.3, k, size=12, color=c, font=MONO)
    text(s, x + 0.3, 3.0, 3.2, 0.5, h, size=21, bold=True)
    text(s, x + 0.3, 3.55, 3.2, 1.5, body, size=14, color=MUTE)
text(s, 0.85, 5.4, 11.6, 1, [[("The user only hears ", TEXT), ("\"done\"", LIME, True), (" when the checker sees it — with a ", TEXT),
     ("confirmation number", LIME), (" and a ", TEXT), ("tamper-evident proof packet.", LIME)]], size=21)

# 5 ---------------------------------------------------------------- Demo flow
s = base(5, "Live demo flow",
 "Switch to the live app now. Tap Cancel on the gym card. Approve YES on the phone (zero-spend mandate). Watch the live Notte browser. "
 "The agent claims done; the auditor boots a smol microVM (~3.8s) and scrapes the real account page: PAUSED. UNVERIFIED stamp, no 'done' message. "
 "Click 'Learn from trace': 22 spans from traceroot, 3 rules in ~15s. A judge picks a seed; the portal re-skins. 'Run 2 · with rules': VERIFIED, SA-46229. "
 "'Charge me again' -> YES -> dispute filed with the proof packet.")
title(s, "One tap. Two runs. One verified receipt.", size=40, h=0.9)
row1 = [("Tap Cancel", "zombie gym card", LINE, TEXT), ("YES on phone", "zero-spend mandate", LINE, TEXT), ("Worker agent", "Notte live browser", LINE, TEXT),
        ("CLAIMS done", "\"cancellation complete\"", LINE, AMBER), ("Auditor microVM", "smol · Notte scrape", RED, TEXT)]
row2 = [("Learn from trace", "traceroot → gpt-5.4", LINE, TEXT), ("Judge picks seed", "new brand + layout", LINE, TEXT),
        ("Run 2 · rules", "playbook applied", LINE, TEXT), ("VERIFIED", "SA-46229 · proof packet", LIME, LIME)]


def node(s, x, y, w, t, sub, border, tc):
    card(s, x, y, w, 0.95, border=border)
    text(s, x, y + 0.14, w, 0.4, t, size=16, bold=True, color=tc, align=PP_ALIGN.CENTER)
    text(s, x, y + 0.52, w, 0.3, sub, size=11, color=MUTE, align=PP_ALIGN.CENTER)


def arrow(s, x1, y1, x2, y2, color=LIME):
    c = s.shapes.add_connector(1, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = color; c.line.width = Pt(2)
    ln = c.line._get_or_add_ln()
    tail = etree.SubElement(ln, qn("a:tailEnd")); tail.set("type", "triangle")


for i, (t, sub, bc, tc) in enumerate(row1):
    x = 0.85 + i * 2.4
    node(s, x, 2.3, 2.05, t, sub, bc, tc)
    if i < 4: arrow(s, x + 2.05, 2.77, x + 2.4, 2.77, AMBER if i == 3 else LIME)
node(s, 4.9, 3.85, 3.4, "UNVERIFIED · PAUSED", "no \"done\" message sent", RED, RED)
arrow(s, 10.45, 3.25, 8.3, 4.3, RED)
for i, (t, sub, bc, tc) in enumerate(row2):
    x = 1.6 + i * 2.75
    node(s, x, 5.35, 2.35, t, sub, bc, tc)
    if i < 3: arrow(s, x + 2.35, 5.82, x + 2.75, 5.82)
arrow(s, 4.9, 4.3, 2.75, 5.35, RED)
text(s, 6.5, 6.45, 6, 0.3, "bills again → YES → dispute filed with proof", size=12, color=DIM, font=MONO, align=PP_ALIGN.RIGHT)

# 6 ---------------------------------------------------------------- Architecture
s = base(6, "Architecture · the sponsor stack, load-bearing",
 "Every sponsor is load-bearing. Notte: the cloud browser the worker drives via observe/execute, with the live viewer embedded, plus a separate scrape for the auditor. "
 "smol machines: the hardware-isolated microVM for the auditor, python:3.12-alpine, ~3.8s boot. traceroot: every step is a span; the rule writer pulls spans back via the public API. "
 "OpenAI: gpt-4.1-mini planner, gpt-5.4 rule writer. Photon/iMessage: approvals on your phone. Full diagram in docs/architecture.svg.")
title(s, "Every sponsor does a job nobody else can.", size=40, h=0.9)
cells = [("Notte", "Cloud browser driven via observe / execute. Live viewer embedded. Separate scrape for the auditor."),
         ("smol machines", "Hardware-isolated microVM for the auditor: python:3.12-alpine, ~3.8s boot."),
         ("traceroot", "Every step is a span. Rule writer pulls spans back from the public API; rules cite span ids."),
         ("OpenAI", "gpt-4.1-mini planner (~half a cent/run). gpt-5.4 rule writer thinks once, offline."),
         ("Photon · iMessage", "Approvals on your phone. YES to cancel, YES to dispute. No mandate, no action."),
         ("Glue", "React ⇄ FastAPI over SSE. Cloudflare tunnel to the portals. SHA-256 proof chain.")]
for i, (h, body) in enumerate(cells):
    x = 0.85 + (i % 3) * 3.95; y = 2.2 + (i // 3) * 2.2
    card(s, x, y, 3.75, 2.0)
    text(s, x + 0.3, y + 0.22, 3.2, 0.4, [[("● ", AMBER if h == "Glue" else LIME), (h, TEXT)]], size=16, bold=True, font=MONO)
    text(s, x + 0.3, y + 0.75, 3.2, 1.2, body, size=14, color=MUTE)

# 7 ---------------------------------------------------------------- Results
s = base(7, "Self-improvement · real measured runs",
 "These are real measured numbers. Run 1, no rules, IronTemple Fitness, seed 0: 7 steps, 25.7s, $0.0031. It claimed 'cancellation is complete'; the auditor found PAUSED. "
 "Learn: 22 spans read from traceroot, 3 rules in about 15 seconds: avoid-retention-pause-substitutes, distrust-final-cta-after-retention-steps, verify-real-account-status-before-claiming-success. "
 "Run 2, rules on, an unseen skin, Summit Athletic Club, seed 7: 8 steps, 28.1s, $0.0053, VERIFIED, confirmation SA-46229. "
 "A $0.005 small model plus a self-learned playbook plus an independent auditor beats trusting a big model.")
title(s, [[("It got fooled once. ", TEXT), ("Then it wrote the rules.", LIME)]], size=38, h=0.9)
for i, (hdr, sub, vals, col, foot, st, stc) in enumerate([
        ("Run 1 · no rules", "IronTemple Fitness · seed 0", [("steps", "7", .70), ("duration", "25.7s", .72), ("cost", "$0.0031", .45)], AMBER,
         "Claimed \"cancellation is complete.\" Auditor: PAUSED", "UNVERIFIED", RED),
        ("Run 2 · with rules", "Summit Athletic Club · seed 7", [("steps", "8", .80), ("duration", "28.1s", .79), ("cost", "$0.0053", .77)], LIME,
         "Unseen skin. Confirmation SA-46229", "VERIFIED", LIME)]):
    x = 0.85 + i * 5.95
    card(s, x, 2.05, 5.7, 2.75)
    text(s, x + 0.3, 2.2, 3, 0.4, hdr, size=19, bold=True)
    text(s, x + 2.8, 2.27, 2.6, 0.3, sub, size=10, color=MUTE, font=MONO, align=PP_ALIGN.RIGHT)
    for j, (lbl, v, frac) in enumerate(vals):
        y = 2.8 + j * 0.42
        text(s, x + 0.3, y, 1.2, 0.3, lbl, size=12, color=MUTE, font=MONO)
        tr = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x + 1.5), Inches(y + 0.06), Inches(2.6), Inches(0.13))
        tr.fill.solid(); tr.fill.fore_color.rgb = RGBColor(0x16, 0x1A, 0x22); tr.line.fill.background(); tr.adjustments[0] = 0.5
        bf = s.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(x + 1.5), Inches(y + 0.06), Inches(2.6 * frac), Inches(0.13))
        bf.fill.solid(); bf.fill.fore_color.rgb = col; bf.line.fill.background(); bf.adjustments[0] = 0.5
        text(s, x + 4.2, y - 0.02, 1.2, 0.3, v, size=14, bold=True, font=MONO, align=PP_ALIGN.RIGHT)
    text(s, x + 0.3, 4.1, 3.2, 0.6, foot, size=12, color=MUTE)
    stamp(s, x + 3.55, 4.12, 1.85, 0.52, st, stc, rot=-6, size=17)
card(s, 0.85, 5.0, 6.9, 1.65)
text(s, 1.1, 5.12, 6.5, 0.3, [[("LEARN · ", MUTE), ("22 spans", LIME), (" from traceroot → ", MUTE), ("3 rules", LIME), (" in ~15s", MUTE)]], size=12, font=MONO)
text(s, 1.1, 5.5, 6.5, 1.1, [[("+ ", LIME), ("avoid-retention-pause-substitutes", TEXT)], [("+ ", LIME), ("distrust-final-cta-after-retention-steps", TEXT)],
     [("+ ", LIME), ("verify-real-account-status-before-claiming-success", TEXT)]], size=13, font=MONO, spacing=3)
card(s, 7.95, 5.0, 4.6, 1.65)
text(s, 8.2, 5.15, 4.15, 1.0, [[("A ", TEXT), ("$0.005 small model", LIME), (" + a self-learned playbook + an independent auditor ", TEXT), ("beats trusting a big model.", TEXT, True)]], size=15)
text(s, 8.2, 6.12, 4.15, 0.4, "(gpt-4.1 passed run 1 by reading fine print — sometimes isn't a guarantee)", size=10, color=DIM, font=MONO)

# 8 ---------------------------------------------------------------- Trust & safety
s = base(8, "Trust & safety",
 "Four layers. A zero-spend guard: deterministic regex, not an LLM, on every click label, so 'claim the deal', 'upgrade', 'freeze for $5' are refused before reaching the browser. "
 "Vault credentials: the planner says 'login', the runtime injects email and password; secrets never enter the prompt. "
 "The auditor runs in a hardware-isolated smol microVM with its own Notte session; the maker cannot talk the checker into anything. "
 "And a tamper-evident proof packet: a SHA-256 hash chain over every step plus the auditor verdict, which backs the bank dispute.")
title(s, [[("Built for an agent that ", TEXT), ("doesn't trust itself.", LIME)]], size=42, h=0.9)
items = [("Zero-spend guard", RED, "Deterministic, non-LLM regex on every click label. \"Claim 50% off\", \"Upgrade\", \"Freeze for $5\" → refused before the browser."),
         ("Vault credentials", AMBER, "Planner emits login; the runtime injects email + password. Secrets never enter the prompt; redacted from logs."),
         ("Auditor in a microVM", LIME, "Hardware-isolated smol VM, separate Notte session, regex on the real account page. The maker can't sway the checker."),
         ("Tamper-evident proof", LIME, "SHA-256 hash chain over every step + auditor verdict + trace id. Same packet backs the bank dispute.")]
for i, (h, c, body) in enumerate(items):
    x = 0.85 + (i % 2) * 5.95; y = 2.2 + (i // 2) * 1.85
    card(s, x, y, 5.7, 1.65)
    bar = s.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x + 0.3), Inches(y + 0.3), Inches(0.06), Inches(1.05))
    bar.fill.solid(); bar.fill.fore_color.rgb = c; bar.line.fill.background()
    text(s, x + 0.55, y + 0.25, 4.9, 0.4, h, size=19, bold=True)
    text(s, x + 0.55, y + 0.72, 4.9, 0.9, body, size=13, color=MUTE)
text(s, 0.85, 6.05, 11.6, 0.4, [[("hₙ = sha256(hₙ₋₁ ‖ stepₙ)  →  final = sha256(h_N ‖ audit)   ", DIM), ("// change one step, every later hash breaks", LIME)]], size=13, font=MONO)

# 9 ---------------------------------------------------------------- Market
s = base(9, "Market & business",
 "Two ways to get paid for verified-done. Consumer: a free app that takes a cut of the money it actually recovers; only auditor-verified cancellations count, so our incentive matches the user's. "
 "B2B: a 'verified-done' API for agent companies. Every agent that books, cancels, refunds or files needs an independent checker and a proof packet. "
 "Industry surveys estimate $200+ per American per year wasted on forgotten subscriptions, and every dark pattern we meet becomes a shared rule.")
title(s, [[("Two ways to get paid for ", TEXT), ("\"verified done.\"", LIME)]], size=42, h=0.9)
for i, (k, c, h, body) in enumerate([
        ("CONSUMER", LIME, "Free app. We take a cut of money recovered.", "Connect your bank, see the zombies, tap cancel. Only verified cancellations count toward savings — our incentive matches yours."),
        ("B2B · API", AMBER, "\"Verified-done\" for every agent company.", "Any agent that books, cancels, refunds or files needs an independent checker + proof packet. We sell the checker and the learned playbooks.")]):
    x = 0.85 + i * 5.95
    card(s, x, 2.2, 5.7, 2.5)
    text(s, x + 0.3, 2.4, 5, 0.3, k, size=12, color=c, font=MONO)
    text(s, x + 0.3, 2.75, 5.1, 0.9, h, size=22, bold=True)
    text(s, x + 0.3, 3.65, 5.1, 1.0, body, size=14, color=MUTE)
text(s, 0.85, 4.95, 3.5, 1.2, [[("$200+", LIME)]], size=66, bold=True)
text(s, 4.4, 5.15, 8, 1.2, "wasted per American per year on forgotten subscriptions (industry surveys estimate) — and every new dark pattern we meet becomes a rule shared across users.", size=17, color=MUTE)

# 10 --------------------------------------------------------------- Close
s = base(10, "The ask",
 "[2:45-3:00] Close. 'Every personal agent will eventually say done. Receipts is how you know it's true. "
 "Cancellation is the wedge. Verified-done is the product. Pick a seed and try to fool it.'")
text(s, 0.85, 1.25, 11.6, 2.2, [[("Cancellation is the wedge.", TEXT)], [("Verified-done is the product.", LIME)]], size=50, bold=True)
for i, (k, body) in enumerate([("TRY IT", "Pick any seed. Watch it get fooled, learn, and come back verified."),
                               ("PILOT", "Agent teams who need a checker + proof packet for real-world actions."),
                               ("INTROS", "Banks & fintechs who want verified cancellations and disputes.")]):
    x = 0.85 + i * 3.95
    card(s, x, 3.75, 3.75, 1.5)
    text(s, x + 0.3, 3.95, 3.2, 0.3, k, size=12, color=LIME, font=MONO)
    text(s, x + 0.3, 4.3, 3.2, 0.9, body, size=15)
text(s, 0.85, 5.75, 11.6, 0.4, "built solo today by vnmoorthy · Notte · smol machines · traceroot · OpenAI · Photon", size=13, color=MUTE, font=MONO)

prs.save(OUT)
print("saved", OUT, len(prs.slides), "slides")
