import { ShieldCheck, TrendingDown } from 'lucide-react'
import type { State } from '../types'
import { Counter, HudCorners } from './ui'

export function MoneyCard({ state }: { state: State | null }) {
  const saved = state?.savings_per_year ?? 0
  const leak = state?.leaking_per_year ?? 0
  return (
    <section className="glass hud p-4 relative shrink-0">
      <HudCorners />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-16 -right-10 size-44 rounded-full bg-lime/10 blur-3xl" />
      </div>
      <div className="relative flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.18em] hud-title">
        <span className="hud-code">00 //</span> <ShieldCheck className="size-3.5 text-lime" /> Recovered
      </div>
      <div className="relative mt-1.5 flex items-baseline gap-1">
        <span key={saved} className="flicker">
          <Counter value={saved} prefix="$" className="font-mono text-[42px] leading-none font-bold tracking-tight text-lime text-glow-lime" />
        </span>
        <span className="font-mono text-[15px] text-lime/70 font-medium">/yr</span>
      </div>
      <div className="relative mt-1 font-mono text-[10.5px] uppercase tracking-wider text-white/45">auditor-verified cancellations only</div>
      <div className="relative mt-3 pt-3 border-t border-line flex items-center justify-between">
        <span className="flex items-center gap-1.5 font-mono uppercase tracking-wider text-[11px] text-white/60">
          <TrendingDown className="size-3.5 text-danger" /> Still leaking
        </span>
        <span key={leak} className="flicker flex items-baseline gap-0.5">
          <Counter value={leak} prefix="$" className="font-mono text-[20px] font-bold text-danger text-glow-red" />
          <span className="text-[11px] text-danger/70">/yr</span>
        </span>
      </div>
    </section>
  )
}
