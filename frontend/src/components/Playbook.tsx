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
                  initial={{ opacity: 0, y: -10, scale: 0.97 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    boxShadow: fresh
                      ? ['0 0 0 1px rgba(198,255,61,0.7), 0 0 36px -4px rgba(198,255,61,0.55)', '0 0 0 1px rgba(198,255,61,0.15), 0 0 0 0 rgba(198,255,61,0)']
                      : '0 0 0 0 rgba(0,0,0,0)',
                  }}
                  exit={{ opacity: 0, x: 20, transition: { duration: 0.2 } }}
                  transition={{ duration: fresh ? 2.4 : 0.3 }}
                  className="group rounded-xl border border-white/[0.08] bg-white/[0.025] p-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="font-mono text-[12.5px] font-semibold text-lime break-all">{r.name}</span>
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
                    <span className="text-white/35 uppercase text-[9.5px] tracking-wider font-semibold mr-1.5">when</span>
                    <span className="text-white/70">{r.trigger}</span>
                  </div>
                  <div className="mt-1 text-[11.5px] leading-snug">
                    <span className="text-white/35 uppercase text-[9.5px] tracking-wider font-semibold mr-1.5">do</span>
                    <span className="text-white/85">{r.instruction}</span>
                  </div>
                  {r.source_spans.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      <span className="text-[9.5px] uppercase tracking-wider text-white/30 mr-0.5">cites</span>
                      {r.source_spans.map((sp) => (
                        <Chip key={sp} mono className="text-[9.5px]">
                          {sp}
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
