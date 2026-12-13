import { Brain, Dice5, ExternalLink, Landmark, Loader2, Paintbrush, Play, Repeat, Zap } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import type { Run, State } from '../types'
import { api } from '../api'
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
      title="Mission control"
      icon={<Zap className="size-3.5" />}
      className="shrink-0"
      bodyClassName="p-3 space-y-2"
      right={
        busy && (
          <span className="flex items-center gap-1.5 text-[11px] text-sky-300">
            <span className="size-1.5 rounded-full bg-sky-400 pulse-dot" /> run in progress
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
            className="w-0 flex-1 min-w-0 h-8 rounded-lg bg-black/40 border border-white/10 px-2.5 font-mono text-[13px] outline-none focus:border-lime/50"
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
          variant="primary"
          className="w-full"
          disabled={busy || pending !== null}
          onClick={() => run('r2', () => act('Run 2', () => api.run(true)))}
        >
          {spin('r2', <Play className="size-3.5" />)} Run 2 · with rules
        </Btn>
      </Step>
      <Step n={5}>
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
      <span className="size-5 shrink-0 rounded-full border border-white/10 text-[10px] font-mono text-white/40 grid place-items-center">{n}</span>
      {children}
    </div>
  )
}
