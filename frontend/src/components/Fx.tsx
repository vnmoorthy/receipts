import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Lightweight drifting starfield: <=60 particles, one canvas, pauses when hidden. */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')
    if (!ctx) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    let w = 0
    let h = 0
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)
    const N = 60
    const ps = Array.from({ length: N }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      z: 0.3 + Math.random() * 0.7,
      tw: Math.random() * Math.PI * 2,
      cyan: Math.random() < 0.35,
    }))
    let raf = 0
    let last = performance.now()
    const draw = (now: number) => {
      const dt = Math.min(64, now - last) / 16.67
      last = now
      ctx.clearRect(0, 0, w, h)
      for (const p of ps) {
        p.y -= 0.12 * p.z * dt
        p.x += 0.04 * p.z * dt
        p.tw += 0.03 * dt
        if (p.y < -4) p.y = h + 4
        if (p.x > w + 4) p.x = -4
        const a = (0.25 + 0.35 * p.z) * (0.65 + 0.35 * Math.sin(p.tw))
        ctx.fillStyle = p.cyan ? `rgba(94,246,255,${a})` : `rgba(220,240,255,${a * 0.8})`
        const r = 0.5 + p.z * 1.1
        ctx.fillRect(p.x, p.y, r, r)
      }
      raf = requestAnimationFrame(draw)
    }
    const start = () => {
      cancelAnimationFrame(raf)
      last = performance.now()
      raf = requestAnimationFrame(draw)
    }
    const onVis = () => (document.hidden ? cancelAnimationFrame(raf) : start())
    if (reduced()) {
      draw(performance.now())
      cancelAnimationFrame(raf)
    } else start()
    document.addEventListener('visibilitychange', onVis)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])
  return <canvas ref={ref} className="fx-layer z-0 w-full h-full" aria-hidden />
}

export function Backdrop() {
  return (
    <>
      <Starfield />
      <div className="grid-floor" aria-hidden />
    </>
  )
}

export function Overlays() {
  return (
    <>
      <div className="fx-layer vignette" aria-hidden />
      <div className="fx-layer scanlines" aria-hidden />
    </>
  )
}

const LINES = ['INITIALIZING RECEIPTS', 'NOTTE LINK ........ OK', 'SMOL HYPERVISOR ... OK', 'TRACEROOT UPLINK .. OK', 'AUDITOR ARMED // TRUST NOTHING']

/** 1.2s boot overlay; click to skip; never blocks interaction (pointer-events off after it starts fading). */
export function Boot() {
  const [show, setShow] = useState(() => !reduced())
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!show) return
    const step = window.setInterval(() => setN((x) => Math.min(LINES.length, x + 1)), 210)
    const done = window.setTimeout(() => setShow(false), 1250)
    return () => {
      window.clearInterval(step)
      window.clearTimeout(done)
    }
  }, [show])
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="boot"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          onClick={() => setShow(false)}
          className="fixed inset-0 z-[100] bg-ink grid place-items-center cursor-pointer"
        >
          <div className="font-mono text-[13px] leading-6 text-holo text-glow-holo min-w-[380px]">
            {LINES.slice(0, n).map((l, i) => (
              <div key={l} className={i === 0 ? 'text-[15px] font-bold tracking-[0.3em]' : i === LINES.length - 1 ? 'text-lime text-glow-lime' : ''}>
                <span className="text-holo/40 mr-2">[{String(i).padStart(2, '0')}]</span>
                {l}
              </div>
            ))}
            <span className="blink inline-block w-2 h-4 bg-holo align-middle" />
            <div className="mt-4 h-[2px] w-full bg-holo/15 overflow-hidden">
              <motion.div className="h-full bg-holo shadow-[0_0_10px_#5ef6ff]" initial={{ width: '0%' }} animate={{ width: '100%' }} transition={{ duration: 1.15, ease: 'linear' }} />
            </div>
            <div className="mt-2 text-[10px] tracking-[0.2em] text-holo/40">CLICK TO SKIP</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
