import { AnimatePresence, motion } from 'framer-motion'
import { Brain, Dice5, Skull, X, ExternalLink, Landmark, Loader2, Paintbrush, Play, Repeat, Zap } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Run, State } from '../types'
import { api, type AdversarySpec } from '../api'
import { Btn, Panel } from './ui'

export function RunControls({
  state,
  busy,
  learnTarget,
  act,
}: {
  state: State | null
  busy: boolean
  learnTarget: Run | null
  act: <T>(label: string, fn: () => Promise<T>) => Promise<T | undefined>
}) {
  const [seed, setSeed] = useState<string>('')
  const [pending, setPending] = useState<string | null>(null)
  const [spec, setSpec] = useState<AdversarySpec | null>(null)
  useEffect(() => {
    if (state?.portal?.seed !== undefined && state.portal.seed !== null) setSeed(String(state.portal.seed))
  }, [state?.portal?.seed])

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setPending(key)
    await fn()
    setPending(null)
  }
  const spin = (k: string, icon: ReactNode) => (pending === k ? <Loader2 className="size-3.5 animate-spin" /> : icon)
  const base = state?.portal?.public_url?.replace(/\/$/, '')
  const seedNum = Number.parseInt(seed, 10)

  return (
    <Panel
      code="04"
      title="Mission control"
      icon={<Zap className="size-3.5" />}
      className="shrink-0"
      bodyClassName="p-3 space-y-2"
      right={
        busy && (
          <span className="flex items-center gap-1.5 text-[11px] text-holo">
            <span className="size-1.5 rounded-full bg-holo pulse-dot" /> run in progress
          </span>
        )
      }
    >
      <Step n={1}>
        <Btn
          className="w-full"
          disabled={busy || pending !== null}
          onClick={() => run('r1', () => act('Run 1', () => api.run(false)))}
        >
          {spin('r1', <Play className="size-3.5" />)} Run 1 · no rules
        </Btn>
      </Step>
      <Step n={2}>
        <Btn
          className="w-full"
          disabled={!learnTarget || busy || pending !== null}
          title={learnTarget ? `Learn from run ${learnTarget.id}` : 'Needs a finished run'}
          onClick={() => learnTarget && run('learn', () => act('Learn', () => api.learn(learnTarget.id)))}
        >
          {spin('learn', <Brain className="size-3.5" />)} Learn from trace
        </Btn>
      </Step>
      <Step n={3}>
        <div className="flex gap-1.5 w-full">
          <input
            value={seed}
            onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, ''))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !Number.isNaN(seedNum))
                run('seed', () => act('Re-skin', () => api.seed(seedNum)))
            }}
            placeholder="seed"
            className="w-0 flex-1 min-w-0 h-8 rounded-[3px] bg-black/50 border border-holo/25 px-2.5 font-mono text-[13px] text-holo outline-none focus:border-holo/70 focus:shadow-[0_0_12px_-3px_rgba(94,246,255,0.6)]"
          />
          <Btn
            className="px-2"
            title="Random seed"
            disabled={busy}
            onClick={() => setSeed(String(Math.floor(Math.random() * 9000) + 1000))}
          >
            <Dice5 className="size-4" />
          </Btn>
          <Btn
            disabled={busy || Number.isNaN(seedNum) || pending !== null}
            onClick={() => run('seed', () => act('Re-skin', () => api.seed(seedNum)))}
          >
            {spin('seed', <Paintbrush className="size-3.5" />)} Re-skin
          </Btn>
        </div>
      </Step>
      <Step n={4}>
        <Btn
          variant="danger"
          className="w-full !border-[#ff2bd6]/60 !bg-gradient-to-r !from-danger/20 !to-[#ff2bd6]/15 !text-[#ff6bdf] font-mono uppercase tracking-[0.12em] text-[12px] font-semibold shadow-[0_0_18px_-4px_rgba(255,43,214,0.65)] hover:!shadow-[0_0_26px_-2px_rgba(255,43,214,0.85)]"
          disabled={busy || pending !== null}
          onClick={() =>
            run('adv', () =>
              act('Adversary', async () => {
                const res = await api.adversary()
                setSpec(res.spec ?? null)
                return res.state
              }),
            )
          }
        >
          {spin('adv', <Skull className="size-3.5" />)} Adversary · invent a trap
        </Btn>
      </Step>
      <AnimatePresence>
        {spec && (
          <motion.div
            initial={{ opacity: 0, scaleY: 0.1, filter: 'brightness(2.5)' }}
            animate={{ opacity: 1, scaleY: 1, filter: 'brightness(1)' }}
            exit={{ opacity: 0, scaleY: 0.1 }}
            transition={{ duration: 0.35 }}
            className="relative ml-7 rounded-[3px] border border-[#ff2bd6]/50 bg-gradient-to-br from-[#ff2bd6]/[0.10] to-danger/[0.06] p-2.5 shadow-[0_0_22px_-8px_rgba(255,43,214,0.8)]"
          >
            <button
              onClick={() => setSpec(null)}
              title="Dismiss"
              className="absolute top-1.5 right-1.5 text-white/45 hover:text-white cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
            <div className="font-mono text-[9.5px] font-bold tracking-[0.2em] text-[#ff6bdf] pr-5">ADVERSARY AI // NEW DARK PATTERN</div>
            {spec.pattern_name && <div className="mt-1 font-mono text-[13px] font-semibold text-white">{spec.pattern_name}</div>}
            <div className="mt-1.5 space-y-0.5 text-[11.5px] leading-snug">
              {spec.labels?.decoy && (
                <div>
                  <span className="font-mono text-[9.5px] uppercase tracking-wider text-danger/80 mr-1.5">decoy</span>
                  <span className="text-white/90">“{spec.labels.decoy}”</span>
                </div>
              )}
              {spec.labels?.real_link && (
                <div>
                  <span className="font-mono text-[9.5px] uppercase tracking-wider text-lime/80 mr-1.5">real</span>
                  <span className="text-white/90">{spec.labels.real_link}</span>
                </div>
              )}
              {spec.why_it_might_work && <div className="pt-0.5 text-white/60 italic">{spec.why_it_might_work}</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <Step n={5}>
        <Btn
          variant="primary"
          className="w-full"
          disabled={busy || pending !== null}
          onClick={() => run('r2', () => act('Run 2', () => api.run(true)))}
        >
          {spin('r2', <Play className="size-3.5" />)} Run 2 · with rules
        </Btn>
      </Step>
      <Step n={6}>
        <Btn
          variant="danger"
          className="w-full"
          disabled={pending !== null}
          onClick={() => run('charge', () => act('Charge again', () => api.chargeAgain()))}
        >
          {spin('charge', <Repeat className="size-3.5" />)} Charge me again
        </Btn>
      </Step>
      {base && (
        <div className="flex gap-3 pt-1 text-[11px] text-white/45">
          <a className="inline-flex items-center gap-1 hover:text-white" href={`${base}/portal/account`} target="_blank" rel="noreferrer">
            <ExternalLink className="size-3" /> Merchant portal
          </a>
          <a className="inline-flex items-center gap-1 hover:text-white" href={`${base}/bank/`} target="_blank" rel="noreferrer">
            <Landmark className="size-3" /> Bank
          </a>
        </div>
      )}
    </Panel>
  )
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="size-5 shrink-0 rounded-[2px] border border-holo/30 text-[10px] font-mono text-holo/70 grid place-items-center">{n}</span>
      {children}
    </div>
  )
}
