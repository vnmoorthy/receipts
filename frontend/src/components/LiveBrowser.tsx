import { AnimatePresence, motion } from 'framer-motion'
import { Globe, Loader2, Lock, ScanEye, ShieldAlert, ShieldCheck } from 'lucide-react'
import type { Run } from '../types'
import { Chip, HudCorners, cx } from './ui'

function embedUrl(u: string) {
  return u + (u.includes('?') ? '&' : '?') + 'mode=embed-minimal&theme=dark&interactive=0'
}

export function LiveBrowser({ run }: { run: Run | null }) {
  const live = run && (run.status === 'running' || run.status === 'queued')
  const checking = run && (run.status === 'claimed_success' || run.status === 'auditing') && !run.audit
  const audit = run?.audit
  const lastUrl = run?.steps.length ? [...run.steps].reverse().find((s) => s.url)?.url : undefined

  return (
    <section className="glass hud flex flex-col shrink-0">
      <HudCorners />
      {/* chrome */}
      <div className="relative flex items-center gap-3 px-3 h-10 border-b border-line shrink-0 bg-gradient-to-r from-holo/[0.06] to-transparent">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] hud-title whitespace-nowrap">
          <span className="hud-code mr-1.5">02 //</span>Live feed
        </h2>
        <div className="flex-1 min-w-0 h-6 rounded-[2px] bg-holo/[0.04] border border-holo/15 flex items-center gap-1.5 px-2.5 text-[11px] font-mono text-holo/60">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">{lastUrl ?? (run ? `${run.brand || 'portal'} · seed ${run.seed}` : 'about:blank')}</span>
        </div>
        {run?.viewer_url && live ? (
          <span className="flex items-center gap-1.5 rounded-[2px] bg-danger/15 border border-danger/50 px-2 h-6 font-mono text-[10.5px] font-bold tracking-[0.16em] text-danger shadow-[0_0_14px_-4px_rgba(255,59,92,0.8)]">
            <span className="size-1.5 rounded-full bg-danger text-danger pulse-dot" /> <span className="blink">LIVE FEED · NOTTE</span>
          </span>
        ) : run?.viewer_url ? (
          <Chip>Notte session</Chip>
        ) : null}
        {run?.worker?.backend === 'smol' && (
          <span title="The worker agent itself is running inside this hardware-isolated smol microVM" className="flex items-center gap-1.5 rounded-[2px] bg-holo/10 border border-holo/50 px-2 h-6 font-mono text-[10.5px] font-bold tracking-[0.12em] text-holo shadow-[0_0_14px_-4px_rgba(94,246,255,0.8)] whitespace-nowrap">
            <span className="size-1.5 rounded-full bg-holo pulse-dot" /> AGENT IN {run.worker.vm_id?.toUpperCase()}
          </span>
        )}
        {run && (
          <Chip tone={run.use_rules ? 'lime' : 'grey'} mono>
            {run.kind} · rules {run.use_rules ? 'on' : 'off'}
          </Chip>
        )}
      </div>

      <div className="w-full flex justify-center bg-black/50">
        <div className="relative w-full aspect-[16/10] max-w-[calc((100vh-460px)*1.6)] min-w-[320px] overflow-hidden">
          {run?.viewer_url ? (
            <iframe
              key={run.viewer_url}
              src={embedUrl(run.viewer_url)}
              title="Notte live browser"
              className="absolute inset-0 w-full h-full border-0 bg-black"
              allow="clipboard-read; clipboard-write"
            />
          ) : (
            <Idle run={run} />
          )}

          {/* auditing overlay */}
          <AnimatePresence>
            {checking && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-ink/75 backdrop-blur-[3px] grid place-items-center overflow-hidden"
              >
                <div className="absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-holo/10 to-transparent scanline pointer-events-none" />
                <Radar />
                <div className="relative text-center px-6">
                  <div className="font-mono text-[11px] tracking-[0.3em] text-holo text-glow-holo mb-2 blink">INDEPENDENT AUDIT · SMOL MICROVM</div>
                  <ScanEye className="size-9 mx-auto text-amber mb-2" />
                  <div className="text-[19px] font-semibold">
                    Agent claims success<span className="text-white/40">…</span>
                  </div>
                  {run?.claim && <div className="mt-1 text-[13px] text-white/50 italic max-w-md mx-auto">“{run.claim}”</div>}
                  <div className="mt-3 inline-flex items-center gap-2 text-[13px] text-amber">
                    <Loader2 className="size-4 animate-spin" />
                    auditor checking in microVM{' '}
                    <span className="font-mono text-amber/80">{run?.audit?.vm_id ?? 'booting…'}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* stamp */}
          <AnimatePresence>
            {audit && run && (
              <motion.div
                key={run.id + String(audit.verified)}
                className="absolute inset-0 grid place-items-center pointer-events-none"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <div className={cx('absolute inset-0', audit.verified ? 'bg-lime/[0.04]' : 'bg-danger/[0.07]')} />
                <motion.div
                  initial={{ scale: 2.6, opacity: 0, rotate: audit.verified ? -2 : -14 }}
                  animate={{ scale: 1, opacity: 1, rotate: audit.verified ? -4 : -9 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 16, mass: 0.9 }}
                  className={cx(
                    'relative px-8 py-4 rounded-[4px] border-[3px] text-center backdrop-blur-sm',
                    audit.verified
                      ? 'stamp-verified border-lime text-lime bg-ink/75 shadow-[0_0_80px_-10px_rgba(198,255,61,0.7),inset_0_0_30px_-8px_rgba(198,255,61,0.5)]'
                      : 'border-danger text-danger bg-ink/75 shadow-[0_0_80px_-10px_rgba(255,59,92,0.75),inset_0_0_30px_-8px_rgba(255,59,92,0.5)]',
                  )}
                >
                  <div>
                    <motion.div
                      className="flex items-center justify-center gap-3 text-[52px] font-black tracking-[0.1em] leading-none"
                      initial={audit.verified ? undefined : { x: 0 }}
                      animate={audit.verified ? undefined : { x: [0, -6, 5, -3, 2, 0], skewX: [0, 8, -6, 3, 0, 0] }}
                      transition={{ duration: 0.45, delay: 0.15 }}
                    >
                      {audit.verified ? <ShieldCheck className="size-11" strokeWidth={2.6} /> : <ShieldAlert className="size-11" strokeWidth={2.6} />}
                      <span
                        className={audit.verified ? 'text-glow-lime' : 'glitch text-glow-red'}
                        data-text={audit.verified ? 'VERIFIED' : 'UNVERIFIED'}
                      >
                        {audit.verified ? 'VERIFIED' : 'UNVERIFIED'}
                      </span>
                    </motion.div>
                  </div>
                  <div className="mt-2 text-[14px] font-mono font-semibold tracking-wide">
                    {audit.verified
                      ? audit.confirmation
                        ? `Confirmation #${audit.confirmation}`
                        : `Account actually: ${audit.status}`
                      : `Account actually: ${audit.status}`}
                  </div>
                  <div className="mt-1 text-[10.5px] font-mono opacity-60">
                    independent audit · {audit.backend === 'smol' ? 'smol microVM' : 'subprocess'}
                    {audit.vm_id ? ` ${audit.vm_id}` : ''}
                    {audit.boot_ms ? ` · boot ${audit.boot_ms}ms` : ''}
                  </div>
                </motion.div>
                {audit.evidence && (
                  <div className="absolute bottom-3 inset-x-3 text-[11px] font-mono text-white/80 bg-ink/85 border border-holo/25 rounded-[2px] px-3 py-1.5 truncate">
                    evidence: {audit.evidence}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <Reticle />
        </div>
      </div>
    </section>
  )
}

function Idle({ run }: { run: Run | null }) {
  const busy = run && (run.status === 'running' || run.status === 'queued')
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      <div className="absolute inset-0 bg-grid opacity-60" />
      <div className="absolute size-[420px] rounded-full bg-holo/[0.05] blur-3xl" />
      <div className="absolute size-[260px] rounded-full border border-holo/15 border-dashed spin-slow" />
      <div className="absolute size-[190px] rounded-full border border-holo/10 spin-rev" style={{ borderTopColor: 'rgba(94,246,255,0.5)' }} />
      <div className="relative text-center">
        <div className="mx-auto size-14 rounded-[3px] border border-holo/30 bg-holo/[0.05] grid place-items-center mb-4 shadow-[0_0_20px_-6px_rgba(94,246,255,0.6)]">
          {busy ? <Loader2 className="size-6 text-lime animate-spin" /> : <Globe className="size-6 text-holo/60" />}
        </div>
        <div className="font-mono uppercase tracking-[0.18em] text-[13px] font-medium text-holo/90 text-glow-holo">
          {busy ? 'Spinning up a Notte cloud browser…' : run ? 'Browser session ended' : 'No browser session'}
        </div>
        <div className="mt-1.5 text-[12px] text-white/50 max-w-xs mx-auto">
          {busy
            ? 'The live view appears here as soon as the session is ready.'
            : 'Start a run to watch the worker agent navigate the merchant portal live.'}
        </div>
      </div>
    </div>
  )
}

function Reticle() {
  const c = 'absolute size-7 border-holo/80 pointer-events-none drop-shadow-[0_0_4px_rgba(94,246,255,0.8)]'
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden>
      <span className={cx(c, 'top-2 left-2 border-t-2 border-l-2')} />
      <span className={cx(c, 'top-2 right-2 border-t-2 border-r-2')} />
      <span className={cx(c, 'bottom-2 left-2 border-b-2 border-l-2')} />
      <span className={cx(c, 'bottom-2 right-2 border-b-2 border-r-2')} />
      <span className="absolute left-1/2 top-2 -translate-x-1/2 w-10 h-px bg-holo/50" />
      <span className="absolute left-1/2 bottom-2 -translate-x-1/2 w-10 h-px bg-holo/50" />
      <span className="absolute top-1/2 left-2 -translate-y-1/2 h-10 w-px bg-holo/50" />
      <span className="absolute top-1/2 right-2 -translate-y-1/2 h-10 w-px bg-holo/50" />
    </div>
  )
}

function Radar() {
  return (
    <div className="absolute inset-0 grid place-items-center pointer-events-none" aria-hidden>
      <div className="relative size-[min(78%,340px)] aspect-square">
        <div className="absolute inset-0 rounded-full radar-sweep opacity-60" />
        <div className="absolute inset-0 rounded-full border border-holo/40 shadow-[0_0_24px_-6px_rgba(94,246,255,0.6)]" />
        <div className="absolute inset-[18%] rounded-full border border-holo/25 border-dashed spin-slow" />
        <div className="absolute inset-[36%] rounded-full border border-holo/30 spin-rev" style={{ borderTopColor: '#5ef6ff' }} />
        <div className="absolute left-0 right-0 top-1/2 h-px bg-holo/20" />
        <div className="absolute top-0 bottom-0 left-1/2 w-px bg-holo/20" />
      </div>
    </div>
  )
}
