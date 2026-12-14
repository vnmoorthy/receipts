import { Check, Download, FlaskConical, X } from 'lucide-react'
import type { EvalRow, Run } from '../types'
import { Empty, Panel, cx, fmtDur } from './ui'

export function Evals({
  evals,
  runs,
  selectedId,
  onSelect,
}: {
  evals: EvalRow[]
  runs: Run[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const idx = (id: string) => {
    const r = runs.find((x) => x.id === id)
    if (!r) return '—'
    const same = runs.filter((x) => x.kind === r.kind)
    return `${r.kind === 'dispute' ? 'D' : '#'}${same.indexOf(r) + 1}`
  }
  return (
    <Panel
      code="06"
      title="Evals"
      icon={<FlaskConical className="size-3.5" />}
      className="shrink-0 max-h-[34%]"
      bodyClassName="overflow-auto scroll-thin"
    >
      {evals.length === 0 ? (
        <Empty>No finished runs. Each run is scored by the auditor, not the agent.</Empty>
      ) : (
        <table className="w-full text-[11px] whitespace-nowrap">
          <thead className="sticky top-0 bg-panel/95 backdrop-blur text-white/35 text-[10px] uppercase tracking-wider">
            <tr className="[&>th]:font-semibold [&>th]:py-1.5 [&>th]:px-1 [&>th]:text-left">
              <th className="pl-3!">run</th>
              <th>seed</th>
              <th>rules</th>
              <th>audit</th>
              <th className="text-right!">steps</th>
              <th className="text-right!">time</th>
              <th className="text-right!">cost</th>
              <th className="text-right!">fired</th>
              <th className="pr-3!" />
            </tr>
          </thead>
          <tbody className="font-mono">
            {evals.map((e) => {
              const fired = Array.isArray(e.rules_fired) ? e.rules_fired.length : e.rules_fired ?? 0
              return (
                <tr
                  key={e.run_id}
                  onClick={() => onSelect(e.run_id)}
                  className={cx(
                    'cursor-pointer border-t border-line hover:bg-white/[0.03] [&>td]:py-1.5 [&>td]:px-1',
                    selectedId === e.run_id && 'bg-white/[0.05]',
                  )}
                >
                  <td className="pl-3! text-white/60">{idx(e.run_id)}</td>
                  <td className="text-white/70">{e.seed}</td>
                  <td className={e.use_rules ? 'text-lime' : 'text-white/40'}>{e.use_rules ? 'on' : 'off'}</td>
                  <td>
                    {e.verified ? (
                      <span className="inline-flex items-center gap-0.5 text-lime">
                        <Check className="size-3.5" strokeWidth={3} />
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-danger">
                        <X className="size-3.5" strokeWidth={3} />
                      </span>
                    )}
                  </td>
                  <td className="text-right text-white/70">{e.steps}</td>
                  <td className="text-right text-white/70">{fmtDur(e.duration_s)}</td>
                  <td className="text-right text-white/70">{e.cost_usd != null ? `$${e.cost_usd.toFixed(3)}` : '—'}</td>
                  <td className={cx('text-right', fired ? 'text-lime' : 'text-white/35')}>{fired}</td>
                  <td className="pr-3! text-right">
                    {e.verified && (
                      <a
                        href={`/api/proof/${encodeURIComponent(e.run_id)}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(ev) => ev.stopPropagation()}
                        title="Download proof packet"
                        className="inline-flex text-lime/80 hover:text-lime"
                      >
                        <Download className="size-3.5" />
                      </a>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </Panel>
  )
}
