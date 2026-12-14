import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, Signal, Wifi } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Message } from '../types'
import { cx, fmtTime } from './ui'

export function Phone({
  messages,
  onAnswer,
}: {
  messages: Message[]
  onAnswer: (id: string, answer: 'yes' | 'no') => Promise<unknown>
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const [answered, setAnswered] = useState<Record<string, 'yes' | 'no'>>({})
  useEffect(() => {
    const t = window.setTimeout(() => {
      const el = scroller.current
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
    }, 80)
    return () => window.clearTimeout(t)
  }, [messages.length, messages[messages.length - 1]?.text])

  return (
    <div className="flex-1 min-h-[260px] flex justify-center">
      <div className="relative h-full w-full max-w-[300px] rounded-[38px] p-[7px] bg-gradient-to-b from-[#1d2a33] to-[#0c1116] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8),0_0_28px_-8px_rgba(94,246,255,0.45),inset_0_0_0_1px_rgba(94,246,255,0.35),inset_0_1px_0_rgba(94,246,255,0.6)]">
        <div className="relative h-full w-full rounded-[32px] bg-black overflow-hidden flex flex-col">
          {/* status bar */}
          <div className="flex items-center justify-between px-6 pt-2.5 pb-1 text-[10.5px] font-semibold text-white/90 shrink-0">
            <span>9:41</span>
            <div className="absolute left-1/2 -translate-x-1/2 top-2 h-[18px] w-[76px] rounded-full bg-[#0b0b0d] border border-white/5" />
            <span className="flex items-center gap-1">
              <Signal className="size-3" />
              <Wifi className="size-3" />
              <span className="inline-block w-5 h-2.5 rounded-[3px] border border-white/60 relative">
                <span className="absolute inset-[1.5px] right-[4px] bg-white rounded-[1px]" />
              </span>
            </span>
          </div>
          {/* header */}
          <div className="flex flex-col items-center pb-2 pt-1 border-b border-white/[0.06] bg-[#0f0f11]/90 shrink-0 relative">
            <ChevronLeft className="size-5 text-imsg absolute left-3 top-3" />
            <div className="size-8 rounded-full bg-gradient-to-b from-lime to-lime/60 grid place-items-center text-ink text-[11px] font-bold">
              R
            </div>
            <div className="text-[10.5px] text-white/80 mt-0.5">Receipts agent</div>
          </div>
          {/* thread */}
          <div ref={scroller} className="flex-1 overflow-y-auto scroll-thin px-2.5 py-2 space-y-1.5">
            {messages.length === 0 && (
              <div className="h-full grid place-items-center text-center text-[11px] text-white/30 px-6">
                iMessage thread is quiet. Tap “Cancel” on a subscription to start.
              </div>
            )}
            <AnimatePresence initial={false}>
              {messages.map((m) => {
                const mine = m.from === 'user'
                const ans = m.approval?.answered ?? answered[m.id]
                return (
                  <motion.div
                    key={m.id}
                    layout
                    initial={{ opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className={cx('flex flex-col', mine ? 'items-end' : 'items-start')}
                  >
                    <div
                      className={cx(
                        'max-w-[82%] px-3 py-1.5 text-[12.5px] leading-snug rounded-[17px] whitespace-pre-wrap break-words',
                        mine ? 'bg-imsg text-white rounded-br-[5px]' : 'bg-[#26262a] text-white/95 rounded-bl-[5px]',
                      )}
                    >
                      {m.text}
                    </div>
                    {m.approval && (
                      <div className="mt-1 flex gap-1.5">
                        {ans ? (
                          <span className={cx('text-[10px] font-medium px-2', ans === 'yes' ? 'text-lime' : 'text-white/40')}>
                            Answered {ans.toUpperCase()}
                          </span>
                        ) : (
                          (['yes', 'no'] as const).map((a) => (
                            <motion.button
                              key={a}
                              whileTap={{ scale: 0.94 }}
                              onClick={async () => {
                                setAnswered((x) => ({ ...x, [m.id]: a }))
                                const r = await onAnswer(m.id, a)
                                if (r === undefined)
                                  setAnswered((x) => {
                                    const n = { ...x }
                                    delete n[m.id]
                                    return n
                                  })
                              }}
                              className={cx(
                                'h-7 px-4 rounded-full text-[11.5px] font-semibold cursor-pointer',
                                a === 'yes' ? 'bg-imsg text-white shadow-[0_0_16px_-4px_#0a84ff]' : 'bg-[#26262a] text-white/80',
                              )}
                            >
                              {a.toUpperCase()}
                            </motion.button>
                          ))
                        )}
                      </div>
                    )}
                    <span className="text-[9px] text-white/25 px-2 mt-0.5">{fmtTime(m.ts)}</span>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
          <div className="shrink-0 px-3 pb-3 pt-1.5">
            <div className="h-7 rounded-full border border-white/10 px-3 text-[11px] text-white/25 flex items-center">iMessage</div>
          </div>
        </div>
      </div>
    </div>
  )
}
