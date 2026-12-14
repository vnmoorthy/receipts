import { AnimatePresence, motion } from 'framer-motion'
import { CreditCard, Loader2 } from 'lucide-react'
import { useState } from 'react'
import type { Subscription } from '../types'
import { Btn, Chip, Empty, Panel, cx, fmtMoney } from './ui'

const statusTone = {
  active: 'grey',
  cancelling: 'amber',
  cancelled: 'lime',
  zombie: 'red',
} as const

function hue(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360
  return h
}

export function Subscriptions({
  subs,
  onCancel,
}: {
  subs: Subscription[]
  onCancel: (id: string) => Promise<unknown>
}) {
  const [pending, setPending] = useState<string | null>(null)
  const monthly = subs
    .filter((s) => s.status !== 'cancelled')
    .reduce((a, s) => a + (s.cadence === 'yr' ? s.amount / 12 : s.amount), 0)
  return (
    <Panel
      code="01"
      title="Subscriptions"
      icon={<CreditCard className="size-3.5" />}
      right={subs.length > 0 && <span className="text-[11px] font-mono text-white/40">{fmtMoney(monthly)}/mo</span>}
      className="shrink min-h-[150px]"
      bodyClassName="overflow-y-auto scroll-thin"
    >
      {subs.length === 0 ? (
        <Empty>No subscriptions detected yet.</Empty>
      ) : (
        <ul className="divide-y divide-line">
          <AnimatePresence initial={false}>
            {subs.map((s) => {
              const logo = (s.logo || s.merchant || '?').trim()
              const letter = logo.length <= 2 ? logo : logo[0]
              const h = hue(s.merchant)
              const canCancel = s.status === 'active' || s.status === 'zombie'
              return (
                <motion.li
                  key={s.id}
                  layout
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  className={cx('flex items-center gap-3 px-4 py-2.5', s.status === 'cancelled' && 'opacity-55')}
                >
                  <div
                    className="size-8 shrink-0 rounded-lg grid place-items-center text-[13px] font-bold"
                    style={{ background: `hsl(${h} 70% 55% / 0.16)`, color: `hsl(${h} 85% 72%)`, border: `1px solid hsl(${h} 70% 60% / 0.25)` }}
                  >
                    {letter.toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className={cx('text-[13px] font-medium truncate', s.status === 'cancelled' && 'line-through decoration-white/30')}>
                        {s.merchant}
                      </span>
                      <Chip tone={statusTone[s.status] ?? 'grey'}>{s.status}</Chip>
                    </div>
                    <div className="flex items-center gap-2 text-[11.5px] text-white/45 mt-0.5">
                      <span className="font-mono">
                        {fmtMoney(s.amount)}/{s.cadence}
                      </span>
                      {s.flag && <span className={cx('truncate', s.status === 'zombie' ? 'text-danger/85' : 'text-amber/85')}>{s.flag}</span>}
                    </div>
                  </div>
                  {canCancel && (
                    <Btn
                      variant="danger"
                      className="h-7 px-2.5 text-[11.5px]"
                      disabled={pending === s.id}
                      onClick={async () => {
                        setPending(s.id)
                        await onCancel(s.id)
                        setPending(null)
                      }}
                    >
                      {pending === s.id ? <Loader2 className="size-3 animate-spin" /> : 'Cancel'}
                    </Btn>
                  )}
                  {s.status === 'cancelling' && <Loader2 className="size-4 animate-spin text-amber" />}
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  )
}
