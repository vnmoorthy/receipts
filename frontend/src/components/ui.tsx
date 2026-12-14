import { animate, motion, useMotionValue, useTransform } from 'framer-motion'
import { useEffect, useState, type ReactNode } from 'react'

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(' ')
}

export function Panel({
  title,
  icon,
  right,
  children,
  className,
  bodyClassName,
  code,
}: {
  code?: string
  title?: ReactNode
  icon?: ReactNode
  right?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  return (
    <section className={cx('glass hud flex flex-col min-h-0', className)}>
      <HudCorners />
      {title !== undefined && (
        <header className="relative flex items-center gap-2 px-4 h-10 shrink-0 border-b border-line bg-gradient-to-r from-holo/[0.06] to-transparent">
          {icon && <span className="text-holo/70">{icon}</span>}
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.18em] hud-title whitespace-nowrap">
            {code && <span className="hud-code mr-1.5">{code} //</span>}
            {title}
          </h2>
          <div className="ml-auto flex items-center gap-2">{right}</div>
        </header>
      )}
      <div className={cx('min-h-0 flex-1 relative', bodyClassName)}>{children}</div>
    </section>
  )
}

let sheenSeed = 0
/** Extra two corner brackets + occasional scan sheen (::before/::after supply the other two). */
export function HudCorners() {
  const delay = `${(sheenSeed++ * 2.7) % 11}s`
  return (
    <>
      <span className="hud-c1" />
      <span className="hud-c2" />
      <span className="hud-sheen" style={{ ['--sheen-delay' as string]: delay }} />
    </>
  )
}

export function Counter({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  className,
}: {
  value: number
  prefix?: string
  suffix?: string
  decimals?: number
  className?: string
}) {
  const mv = useMotionValue(value)
  const text = useTransform(mv, (v) =>
    `${prefix}${v.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`,
  )
  useEffect(() => {
    const c = animate(mv, value, { duration: 1.2, ease: [0.16, 1, 0.3, 1] })
    return () => c.stop()
  }, [value, mv])
  return <motion.span className={cx('tabular-nums', className)}>{text}</motion.span>
}

type Tone = 'lime' | 'red' | 'amber' | 'grey' | 'blue'
const toneCls: Record<Tone, string> = {
  lime: 'text-lime bg-lime/10 border-lime/25',
  red: 'text-danger bg-danger/10 border-danger/30',
  amber: 'text-amber bg-amber/10 border-amber/30',
  grey: 'text-white/65 bg-white/5 border-white/12',
  blue: 'text-holo bg-holo/10 border-holo/30',
}

export function Chip({ tone = 'grey', children, className, mono }: { tone?: Tone; children: ReactNode; className?: string; mono?: boolean }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-[3px] border px-1.5 py-0.5 text-[10.5px] font-medium leading-none whitespace-nowrap',
        mono && 'font-mono',
        toneCls[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

export function Btn({
  children,
  onClick,
  disabled,
  variant = 'ghost',
  className,
  title,
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  variant?: 'primary' | 'ghost' | 'danger' | 'subtle'
  className?: string
  title?: string
}) {
  const v = {
    primary: 'bg-lime text-ink hover:brightness-110 shadow-[0_0_24px_-4px_rgba(198,255,61,0.7),inset_0_0_0_1px_rgba(255,255,255,0.4)] font-semibold',
    ghost: 'border border-holo/30 bg-holo/[0.05] text-[#dffbff] hover:bg-holo/[0.12] hover:border-holo/60 hover:shadow-[0_0_16px_-4px_rgba(94,246,255,0.6)]',
    danger: 'border border-danger/50 bg-danger/10 text-danger hover:bg-danger/20',
    subtle: 'text-white/55 hover:text-holo hover:bg-holo/5',
  }[variant]
  return (
    <motion.button
      whileTap={disabled ? undefined : { scale: 0.97 }}
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[3px] px-3 h-8 text-[12.5px] tracking-wide transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer select-none',
        v,
        className,
      )}
    >
      {children}
    </motion.button>
  )
}

export function Empty({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="h-full min-h-20 flex flex-col items-center justify-center gap-2 text-center px-6 py-4 text-white/35 text-[12px]">
      {icon && <div className="text-white/20">{icon}</div>}
      <div>{children}</div>
    </div>
  )
}

export function fmtMoney(n: number | undefined, decimals = 2) {
  if (n === undefined || n === null || Number.isNaN(n)) return '—'
  return `$${n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}`
}

export function fmtDur(s: number | undefined) {
  if (s === undefined || s === null) return '—'
  if (s < 60) return `${s.toFixed(1)}s`
  return `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s`
}

export function toMs(ts: number | string | undefined): number | undefined {
  if (ts === undefined || ts === null) return undefined
  if (typeof ts === 'number') return ts < 1e12 ? ts * 1000 : ts
  const n = Number(ts)
  if (!Number.isNaN(n)) return n < 1e12 ? n * 1000 : n
  const d = Date.parse(ts)
  return Number.isNaN(d) ? undefined : d
}

export function fmtTime(ts: number | string | undefined) {
  const ms = toMs(ts)
  if (!ms) return ''
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const GLYPHS = '!<>-_\\/[]{}=+*^?#01ABCDEF'
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Scramble-then-resolve text reveal; runs once on mount. */
export function Decrypt({ text, className, duration = 500 }: { text: string; className?: string; duration?: number }) {
  const [out, setOut] = useState(() => (reducedMotion() ? text : ''))
  useEffect(() => {
    if (reducedMotion()) {
      setOut(text)
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / duration)
      const n = Math.floor(p * text.length)
      let s = text.slice(0, n)
      for (let i = n; i < text.length; i++) s += text[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0]
      setOut(s)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, duration])
  return <span className={className}>{out || ' '}</span>
}
