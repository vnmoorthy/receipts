import { AnimatePresence, motion } from 'framer-motion'
import { BookMarked, Trash2 } from 'lucide-react'
import type { Rule } from '../types'
import { Chip, Empty, Panel } from './ui'

export function Playbook({
  rules,
  freshIds,
  onDelete,
}: {
  rules: Rule[]
  freshIds: string[]
  onDelete: (id: string) => void
}) {
  return (
    <Panel
      code="05"
      title="Playbook"
      icon={<BookMarked className="size-3.5" />}
      right={<span className="text-[11px] font-mono text-white/40">{rules.length} rules</span>}
      className="flex-1 min-h-[160px]"
      bodyClassName="overflow-y-auto scroll-thin p-2.5"
    >
      {rules.length === 0 ? (
        <Empty icon={<BookMarked className="size-6" />}>
          0 rules. The agent learns only from its own failures.
        </Empty>
      ) : (
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {rules.map((r) => {
              const fresh = freshIds.includes(r.id)
              return (
                <motion.li
                  key={r.id}
                  layout
                  initial={{ opacity: 0, scaleY: 0.05, scaleX: 1.04, filter: 'brightness(3)', clipPath: 'inset(0 0 100% 0)' }}
                  animate={{
                    opacity: [0, 1, 0.6, 1],
                    scaleY: 1,
                    scaleX: 1,
                    filter: 'brightness(1)',
                    clipPath: 'inset(0 0 0% 0)',
                    boxShadow: fresh
                      ? ['0 0 0 1px rgba(94,246,255,0.9), 0 0 36px -4px rgba(94,246,255,0.7)', '0 0 0 1px rgba(198,255,61,0.7), 0 0 30px -4px rgba(198,255,61,0.55)', '0 0 0 1px rgba(198,255,61,0.15), 0 0 0 0 rgba(198,255,61,0)']
                      : '0 0 0 0 rgba(0,0,0,0)',
                  }}
                  exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
                  transition={{ duration: fresh ? 2.4 : 0.55, opacity: { duration: 0.55 }, scaleY: { duration: 0.4 }, clipPath: { duration: 0.5 } }}
                  className="group relative rounded-[3px] border border-holo/15 bg-gradient-to-br from-holo/[0.05] to-lime/[0.02] p-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="font-mono text-[12.5px] font-semibold text-lime text-glow-lime break-all">{r.name}</span>
                    {r.hits > 0 && (
                      <Chip tone="lime" className="ml-auto shrink-0">
                        {r.hits} hit{r.hits === 1 ? '' : 's'}
                      </Chip>
                    )}
                    <button
                      onClick={() => onDelete(r.id)}
                      title="Delete rule"
                      className={`${r.hits > 0 ? '' : 'ml-auto'} shrink-0 text-white/25 hover:text-danger cursor-pointer opacity-60 group-hover:opacity-100`}
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                  <div className="mt-1.5 text-[11.5px] leading-snug">
                    <span className="font-mono text-holo/60 uppercase text-[9.5px] tracking-wider font-semibold mr-1.5">when</span>
                    <span className="text-white/80">{r.trigger}</span>
                  </div>
                  <div className="mt-1 text-[11.5px] leading-snug">
                    <span className="font-mono text-holo/60 uppercase text-[9.5px] tracking-wider font-semibold mr-1.5">do</span>
                    <span className="text-white/95">{r.instruction}</span>
                  </div>
                  {r.source_spans.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className="font-mono text-[9.5px] uppercase tracking-wider text-holo/45 mr-0.5">cites</span>
                      {r.source_spans.map((sp) => (
                        <Chip key={sp} tone="blue" mono className="text-[9.5px] rounded-none border-l-2 border-l-holo tracking-wider">
                          #{sp}
                        </Chip>
                      ))}
                    </div>
                  )}
                </motion.li>
              )
            })}
          </AnimatePresence>
        </ul>
      )}
    </Panel>
  )
}
