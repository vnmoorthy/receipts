import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Receipt, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { State } from '../types'
import { Btn, cx } from './ui'

const BACKENDS: { key: string; label: string }[] = [
  { key: 'notte', label: 'Notte' },
  { key: 'openai', label: 'OpenAI' },
  { key: 'traceroot', label: 'traceroot' },
  { key: 'smol', label: 'smol' },
  { key: 'imessage', label: 'iMessage' },
]

export function TopBar({
  state,
  sse,
  onReset,
  onHardReset,
}: {
  state: State | null
  sse: boolean
  onReset: () => void
  onHardReset: () => void
}) {
  const [menu, setMenu] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setMenu(false)
    }
    window.addEventListener('mousedown', h)
    return () => window.removeEventListener('mousedown', h)
  }, [])

  return (
    <header className="flex items-center gap-4 px-4 h-14 shrink-0 border-b border-holo/20 bg-ink/70 backdrop-blur-xl relative z-20">
      <div className="data-stream" />
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-[3px] border border-lime/70 bg-lime/10 grid place-items-center shadow-[0_0_22px_-4px_rgba(198,255,61,0.7),inset_0_0_10px_rgba(198,255,61,0.25)]">
          <Receipt className="size-[17px] text-lime" strokeWidth={2.4} />
        </div>
        <div className="leading-tight">
          <div className="holo-text font-mono text-[17px] font-bold tracking-[0.42em]">RECEIPTS</div>
          <div className="hidden 2xl:block whitespace-nowrap font-mono text-[9.5px] uppercase tracking-[0.16em] text-holo/55">the agent that doesn't trust itself</div>
        </div>
      </div>

      <div className="h-7 w-px bg-holo/25" />

      <div className="flex items-center gap-1.5">
        {BACKENDS.map(({ key, label }) => {
          const v = state?.backends?.[key] ?? 'off'
          return (
            <span
              key={key}
              title={`${label}: ${v}`}
              className={cx(
                'inline-flex items-center gap-1.5 whitespace-nowrap rounded-[2px] border px-2 h-6 font-mono uppercase tracking-[0.08em] text-[10.5px] font-semibold',
                v === 'live' && 'border-lime/35 bg-lime/[0.07] text-lime shadow-[0_0_10px_-4px_rgba(198,255,61,0.8)]',
                v === 'fallback' && 'border-amber/40 bg-amber/[0.08] text-amber',
                v === 'off' && 'border-white/12 bg-white/[0.03] text-white/40',
              )}
            >
              <span
                className={cx(
                  'size-1.5 rounded-full',
                  v === 'live' && 'bg-lime text-lime pulse-dot',
                  v === 'fallback' && 'bg-amber',
                  v === 'off' && 'bg-white/25',
                )}
              />
              {label}
              {v === 'fallback' && <span className="text-[9.5px] uppercase tracking-wide opacity-70">fallback</span>}
            </span>
          )
        })}
        <span
          title={sse ? 'Event stream connected' : 'Event stream reconnecting'}
          className={cx('ml-1 whitespace-nowrap text-[10px] font-mono uppercase tracking-wider', sse ? 'text-white/35' : 'text-amber')}
        >
          {sse ? '● stream' : '○ reconnecting'}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <UtcClock />
        {state?.portal && (
          <div className="flex items-center gap-2 whitespace-nowrap rounded-[3px] border border-holo/25 bg-holo/[0.04] h-8 px-3 text-[12px]">
            <span className="font-mono uppercase text-[10px] tracking-wider text-holo/60">Portal</span>
            <span className="font-medium">{state.portal.brand || '—'}</span>
            <span className="font-mono text-white/45">seed {state.portal.seed ?? '—'}</span>
            {state.portal.status && (
              <span
                className={cx(
                  'font-mono text-[10.5px] uppercase',
                  state.portal.status === 'cancelled' ? 'text-lime' : state.portal.status === 'active' ? 'text-white/60' : 'text-amber',
                )}
              >
                {state.portal.status}
              </span>
            )}
          </div>
        )}
        <div className="flex items-center" ref={ref}>
          <Btn onClick={onReset} className="rounded-r-none">
            <RotateCcw className="size-3.5" /> Reset demo
          </Btn>
          <div className="relative">
            <Btn onClick={() => setMenu((m) => !m)} className="rounded-l-none border-l-0 px-2" title="More reset options">
              <ChevronDown className="size-3.5" />
            </Btn>
            <AnimatePresence>
              {menu && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="absolute right-0 top-10 w-60 glass bg-panel/95 rounded-[4px] p-1.5 z-50"
                >
                  <button
                    onClick={() => {
                      setMenu(false)
                      if (confirm('Hard reset wipes all rules and runs. Continue?')) onHardReset()
                    }}
                    className="w-full text-left flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-danger/10 text-danger cursor-pointer"
                  >
                    <Trash2 className="size-4 mt-0.5" />
                    <span>
                      <span className="block text-[12.5px] font-medium">Hard reset</span>
                      <span className="block text-[11px] text-white/45">Wipe rules + runs + evals</span>
                    </span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </header>
  )
}

function UtcClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(t)
  }, [])
  const hms = now.toISOString().slice(11, 19)
  const date = now.toISOString().slice(0, 10).replace(/-/g, '.')
  return (
    <div className="hidden lg:flex flex-col items-end leading-none font-mono">
      <span className="text-[15px] font-semibold tabular-nums text-holo text-glow-holo tracking-[0.08em]">{hms}</span>
      <span className="mt-1 whitespace-nowrap text-[9px] tracking-[0.2em] text-holo/50">UTC · {date}</span>
    </div>
  )
}
