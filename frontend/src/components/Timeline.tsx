import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, Download, ExternalLink, ListTree, ShieldBan } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Run, Step } from '../types'
import { Chip, Empty, Panel, cx, fmtDur } from './ui'

export const statusTone = {
  queued: 'grey',
  running: 'blue',
  claimed_success: 'amber',
  auditing: 'amber',
  verified: 'lime',
  unverified: 'red',
  failed: 'red',
} as const

export function runLabel(run: Run, runs: Run[]) {
  const sorted = runs.filter((r) => r.kind === run.kind)
  const idx = sorted.findIndex((r) => r.id === run.id)
  return run.kind === 'dispute' ? `Dispute ${idx + 1}` : `Run ${idx + 1}`
}

export function Timeline({
  run,
  runs,
  onSelect,
}: {
  run: Run | null
  runs: Run[]
  onSelect: (id: string) => void
}) {
  const scroller = useRef<HTMLDivElement>(null)
  const live = run?.status === 'running' || run?.status === 'queued'
  useEffect(() => {
    const el = scroller.current
    if (el && live) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [run?.steps.length, live])

  return (
    <Panel
      title="Agent trace"
      icon={<ListTree className="size-3.5" />}
      className="flex-1"
      bodyClassName="flex flex-col"
      right={
        <div className="flex items-center gap-1 overflow-x-auto max-w-[520px] scroll-thin">
          {runs.map((r) => (
            <button
              key={r.id}
              onClick={() => onSelect(r.id)}
              className={cx(
                'shrink-0 h-6 px-2 rounded-md text-[11px] font-medium border transition-colors cursor-pointer flex items-center gap-1.5',
                r.id === run?.id ? 'border-white/25 bg-white/10 text-white' : 'border-white/[0.07] text-white/45 hover:text-white/80',
              )}
            >
              <span
                className={cx(
                  'size-1.5 rounded-full',
                  r.status === 'verified' && 'bg-lime',
                  (r.status === 'unverified' || r.status === 'failed') && 'bg-danger',
                  (r.status === 'running' || r.status === 'queued') && 'bg-sky-400 pulse-dot',
                  (r.status === 'claimed_success' || r.status === 'auditing') && 'bg-amber pulse-dot',
                )}
              />
              {runLabel(r, runs)}
            </button>
          ))}
        </div>
      }
    >
      {run ? (
        <>
          {/* metrics strip */}
          <div className="flex items-center gap-3.5 px-4 h-10 border-b border-line shrink-0 text-[11.5px] whitespace-nowrap overflow-hidden">
            <Chip tone={statusTone[run.status] ?? 'grey'} className="uppercase tracking-wider">
              {run.status.replace('_', ' ')}
            </Chip>
            <Metric label="steps" value={String(run.metrics.steps || run.steps.length)} />
            <Metric label="time" value={fmtDur(run.metrics.duration_s)} />
            <Metric label="tokens" value={run.metrics.tokens ? run.metrics.tokens.toLocaleString() : '—'} />
            <Metric label="cost" value={run.metrics.cost_usd ? `$${run.metrics.cost_usd.toFixed(4)}` : '—'} />
            <div className="ml-auto flex items-center gap-2">
              {run.status === 'verified' && (
                <a
                  href={`/api/proof/${encodeURIComponent(run.id)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-lime hover:underline"
                >
                  <Download className="size-3.5" /> Proof
                </a>
              )}
              {run.trace_url ? (
                <a href={run.trace_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-white/70 hover:text-white">
                  Open trace in traceroot <ExternalLink className="size-3" />
                </a>
              ) : run.trace_id ? (
                <span className="font-mono text-white/30">trace {run.trace_id.slice(0, 12)}</span>
              ) : null}
            </div>
          </div>
          <div ref={scroller} className="flex-1 min-h-0 overflow-y-auto scroll-thin py-1">
            {run.steps.length === 0 ? (
              <Empty icon={<BookOpen className="size-6" />}>{live ? 'Waiting for the first step…' : 'No steps recorded for this run.'}</Empty>
            ) : (
              <ol>
                <AnimatePresence initial={false}>
                  {run.steps.map((s) => (
                    <StepRow key={`${run.id}-${s.n}`} s={s} />
                  ))}
                </AnimatePresence>
              </ol>
            )}
          </div>
        </>
      ) : (
        <Empty icon={<ListTree className="size-7" />}>No runs yet. Every step the agent takes will be traced here, span by span.</Empty>
      )}
    </Panel>
  )
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <span className="flex items-baseline gap-1">
      <span className="font-mono font-medium text-white/85">{value}</span>
      <span className="text-white/35">{label}</span>
    </span>
  )
}

function StepRow({ s }: { s: Step }) {
  const [open, setOpen] = useState(false)
  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 8, backgroundColor: 'rgba(198,255,61,0.06)' }}
      animate={{ opacity: 1, y: 0, backgroundColor: 'rgba(0,0,0,0)' }}
      transition={{ duration: 0.45 }}
      onClick={() => setOpen((o) => !o)}
      className="group grid grid-cols-[28px_1fr] gap-x-2 px-4 py-1.5 cursor-pointer hover:bg-white/[0.025]"
    >
      <div className="pt-0.5 flex flex-col items-center">
        <span
          className={cx(
            'size-5 rounded-md grid place-items-center text-[10px] font-mono font-semibold',
            s.ok ? 'bg-white/[0.06] text-white/60' : 'bg-danger/15 text-danger',
          )}
        >
          {s.n}
        </span>
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-sky-300 bg-sky-400/10 rounded px-1.5 py-0.5 shrink-0">
            {s.action}
          </span>
          {s.target && <span className="font-mono text-[11.5px] text-white/75 truncate">{s.target}</span>}
          {s.rule_fired && (
            <Chip tone="lime" mono className="shrink-0">
              RULE: {s.rule_fired}
            </Chip>
          )}
          {s.guard && (
            <Chip tone="amber" mono className="shrink-0 max-w-[260px]">
              <ShieldBan className="size-3 shrink-0" /> <span className="truncate">GUARD BLOCKED: {s.guard}</span>
            </Chip>
          )}
          {s.span_id && <span className="ml-auto pl-2 font-mono text-[9.5px] text-white/25 shrink-0">{s.span_id}</span>}
        </div>
        {s.thought && (
          <div className={cx('mt-0.5 text-[12px] leading-snug text-white/45', open ? 'whitespace-pre-wrap' : 'truncate')}>{s.thought}</div>
        )}
        {open && s.url && <div className="mt-0.5 text-[10.5px] font-mono text-white/30 truncate">{s.url}</div>}
      </div>
    </motion.li>
  )
}
