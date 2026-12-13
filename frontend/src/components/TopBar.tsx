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
    <header className="flex items-center gap-5 px-5 h-14 shrink-0 border-b border-line bg-ink/60 backdrop-blur-xl relative z-20">
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-[10px] bg-lime grid place-items-center shadow-[0_0_28px_-4px_rgba(198,255,61,0.55)]">
          <Receipt className="size-[18px] text-ink" strokeWidth={2.4} />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight">Receipts</div>
          <div className="text-[11px] text-white/45">the agent that doesn't trust itself</div>
        </div>
      </div>

      <div className="h-6 w-px bg-white/10" />

      <div className="flex items-center gap-1.5">
        {BACKENDS.map(({ key, label }) => {
          const v = state?.backends?.[key] ?? 'off'
          return (
            <span
              key={key}
              title={`${label}: ${v}`}
              className={cx(
                'inline-flex items-center gap-1.5 rounded-full border px-2.5 h-6 text-[11px] font-medium',
                v === 'live' && 'border-lime/25 bg-lime/[0.07] text-lime',
                v === 'fallback' && 'border-amber/30 bg-amber/[0.08] text-amber',
                v === 'off' && 'border-white/10 bg-white/[0.03] text-white/35',
              )}
            >
              <span
                className={cx(
                  'size-1.5 rounded-full',
                  v === 'live' && 'bg-lime pulse-dot',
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
          className={cx('ml-1 text-[10px] font-mono uppercase tracking-wider', sse ? 'text-white/35' : 'text-amber')}
        >
          {sse ? '● stream' : '○ reconnecting'}
        </span>
      </div>

      <div className="ml-auto flex items-center gap-3">
        {state?.portal && (
          <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] h-8 px-3 text-[12px]">
            <span className="text-white/40">Portal</span>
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
                  className="absolute right-0 top-10 w-60 glass bg-panel/95 rounded-xl p-1.5 z-50"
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
