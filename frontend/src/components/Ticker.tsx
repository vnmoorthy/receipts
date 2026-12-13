import { AnimatePresence, motion } from 'framer-motion'
import { Terminal } from 'lucide-react'
import type { LogLine } from '../types'
import { cx } from './ui'

const levelCls: Record<string, string> = {
  error: 'text-danger',
  warn: 'text-amber',
  warning: 'text-amber',
  success: 'text-lime',
  info: 'text-white/60',
}

export function Ticker({ logs }: { logs: LogLine[] }) {
  const recent = logs.slice(-4)
  return (
    <footer className="h-8 shrink-0 border-t border-line bg-ink/70 backdrop-blur flex items-center gap-3 px-5 overflow-hidden relative z-10">
      <Terminal className="size-3.5 text-white/30 shrink-0" />
      <div className="flex-1 min-w-0 flex items-center gap-6 overflow-hidden font-mono text-[11px]">
        {recent.length === 0 && <span className="text-white/25">event log idle</span>}
        <AnimatePresence initial={false} mode="popLayout">
          {recent
            .slice()
            .reverse()
            .map((l, i) => (
              <motion.span
                key={l.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: i === 0 ? 1 : 0.45 - i * 0.1, y: 0 }}
                exit={{ opacity: 0 }}
                className={cx('whitespace-nowrap shrink-0', levelCls[l.level] ?? 'text-white/60')}
              >
                <span className="text-white/25 mr-2">{new Date(l.at).toLocaleTimeString([], { hour12: false })}</span>
                {l.text}
              </motion.span>
            ))}
        </AnimatePresence>
      </div>
    </footer>
  )
}
