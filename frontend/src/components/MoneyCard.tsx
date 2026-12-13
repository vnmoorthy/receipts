import { ShieldCheck, TrendingDown } from 'lucide-react'
import type { State } from '../types'
import { Counter } from './ui'

export function MoneyCard({ state }: { state: State | null }) {
  const saved = state?.savings_per_year ?? 0
  const leak = state?.leaking_per_year ?? 0
  return (
    <section className="glass rounded-2xl p-4 relative overflow-hidden shrink-0">
      <div className="absolute -top-16 -right-10 size-44 rounded-full bg-lime/10 blur-3xl pointer-events-none" />
      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">
        <ShieldCheck className="size-3.5 text-lime" /> Recovered
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <Counter value={saved} prefix="$" className="text-[40px] leading-none font-semibold tracking-tight text-lime text-glow-lime" />
        <span className="text-[15px] text-lime/70 font-medium">/yr</span>
      </div>
      <div className="mt-1 text-[11.5px] text-white/40">auditor-verified cancellations only</div>
      <div className="mt-3 pt-3 border-t border-line flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[12px] text-white/55">
          <TrendingDown className="size-3.5 text-danger" /> Still leaking
        </span>
        <span className="flex items-baseline gap-0.5">
          <Counter value={leak} prefix="$" className="text-[20px] font-semibold text-danger" />
          <span className="text-[11px] text-danger/70">/yr</span>
        </span>
      </div>
    </section>
  )
}
