import { AnimatePresence, motion } from 'framer-motion'
import { Globe, Loader2, Lock, ScanEye, ShieldAlert, ShieldCheck } from 'lucide-react'
import type { Run } from '../types'
import { Chip, cx } from './ui'

function embedUrl(u: string) {
  return u + (u.includes('?') ? '&' : '?') + 'mode=embed-minimal&theme=dark&interactive=0'
}

export function LiveBrowser({ run }: { run: Run | null }) {
  const live = run && (run.status === 'running' || run.status === 'queued')
  const checking = run && (run.status === 'claimed_success' || run.status === 'auditing') && !run.audit
  const audit = run?.audit
  const lastUrl = run?.steps.length ? [...run.steps].reverse().find((s) => s.url)?.url : undefined

  return (
    <section className="glass rounded-2xl overflow-hidden flex flex-col shrink-0">
      {/* chrome */}
      <div className="flex items-center gap-3 px-3 h-10 border-b border-line shrink-0">
        <div className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
          <span className="size-2.5 rounded-full bg-white/10" />
        </div>
        <div className="flex-1 min-w-0 h-6 rounded-md bg-white/[0.04] border border-white/[0.06] flex items-center gap-1.5 px-2.5 text-[11px] font-mono text-white/45">
          <Lock className="size-3 shrink-0" />
          <span className="truncate">{lastUrl ?? (run ? `${run.brand || 'portal'} · seed ${run.seed}` : 'about:blank')}</span>
        </div>
        {run?.viewer_url && live ? (
          <span className="flex items-center gap-1.5 rounded-md bg-danger/15 border border-danger/30 px-2 h-6 text-[10.5px] font-bold tracking-wider text-danger">
            <span className="size-1.5 rounded-full bg-danger pulse-dot" /> LIVE · Notte
          </span>
        ) : run?.viewer_url ? (
          <Chip>Notte session</Chip>
        ) : null}
        {run && (
          <Chip tone={run.use_rules ? 'lime' : 'grey'} mono>
            {run.kind} · rules {run.use_rules ? 'on' : 'off'}
          </Chip>
        )}
      </div>

      <div className="w-full flex justify-center bg-black/40">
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
                className="absolute inset-0 bg-ink/70 backdrop-blur-[3px] grid place-items-center"
              >
                <div className="absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-amber/10 to-transparent scanline pointer-events-none" />
                <div className="text-center px-6">
                  <ScanEye className="size-9 mx-auto text-amber mb-3" />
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
                    'relative px-8 py-4 rounded-xl border-[5px] text-center backdrop-blur-sm',
                    audit.verified
                      ? 'border-lime text-lime bg-ink/70 shadow-[0_0_80px_-10px_rgba(198,255,61,0.55)]'
                      : 'border-danger text-danger bg-ink/70 shadow-[0_0_80px_-10px_rgba(255,77,79,0.6)]',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-center gap-3 text-[52px] font-black tracking-[0.08em] leading-none">
                      {audit.verified ? <ShieldCheck className="size-11" strokeWidth={2.6} /> : <ShieldAlert className="size-11" strokeWidth={2.6} />}
                      {audit.verified ? 'VERIFIED' : 'UNVERIFIED'}
                    </div>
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
                  <div className="absolute bottom-3 inset-x-3 text-[11px] font-mono text-white/70 bg-ink/80 border border-line rounded-lg px-3 py-1.5 truncate">
                    evidence: {audit.evidence}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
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
      <div className="absolute size-[420px] rounded-full bg-lime/[0.05] blur-3xl" />
      <div className="relative text-center">
        <div className="mx-auto size-14 rounded-2xl border border-white/10 bg-white/[0.03] grid place-items-center mb-4">
          {busy ? <Loader2 className="size-6 text-lime animate-spin" /> : <Globe className="size-6 text-white/35" />}
        </div>
        <div className="text-[15px] font-medium text-white/75">
          {busy ? 'Spinning up a Notte cloud browser…' : run ? 'Browser session ended' : 'No browser session'}
        </div>
        <div className="mt-1 text-[12px] text-white/35 max-w-xs mx-auto">
          {busy
            ? 'The live view appears here as soon as the session is ready.'
            : 'Start a run to watch the worker agent navigate the merchant portal live.'}
        </div>
      </div>
    </div>
  )
}
