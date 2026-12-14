import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, WifiOff } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { Evals } from './components/Evals'
import { Backdrop, Boot, Overlays } from './components/Fx'
import { LiveBrowser } from './components/LiveBrowser'
import { MoneyCard } from './components/MoneyCard'
import { Phone } from './components/Phone'
import { Playbook } from './components/Playbook'
import { RunControls } from './components/RunControls'
import { Subscriptions } from './components/Subscriptions'
import { Ticker } from './components/Ticker'
import { Timeline } from './components/Timeline'
import { TopBar } from './components/TopBar'
import { toMs } from './components/ui'
import { useReceipts } from './store'
import type { Run } from './types'

const ACTIVE = new Set(['queued', 'running', 'claimed_success', 'auditing'])
const FINISHED = new Set(['verified', 'unverified', 'failed'])

export default function App() {
  const { state, online, sse, logs, newRuleIds, lastStartedRun, act } = useReceipts()
  const [selected, setSelected] = useState<string | null>(null)

  // follow the live run whenever a new one starts
  useEffect(() => {
    if (lastStartedRun) setSelected(null)
  }, [lastStartedRun])

  const runs = useMemo(
    () => [...(state?.runs ?? [])].sort((a, b) => (toMs(a.started_at) ?? 0) - (toMs(b.started_at) ?? 0)),
    [state?.runs],
  )

  const viewRun: Run | null = useMemo(() => {
    const byId = (id: string | null | undefined) => (id ? runs.find((r) => r.id === id) : undefined)
    return byId(selected) ?? byId(state?.current_run_id) ?? runs[runs.length - 1] ?? null
  }, [runs, selected, state?.current_run_id])

  const busy = runs.some((r) => ACTIVE.has(r.status))
  const learnTarget = useMemo(() => {
    const rev = [...runs].reverse().filter((r) => r.kind === 'cancel')
    return rev.find((r) => r.status === 'unverified') ?? rev.find((r) => FINISHED.has(r.status)) ?? null
  }, [runs])

  return (
    <div className="h-full flex flex-col space-bg relative">
      <Backdrop />
      <TopBar
        state={state}
        sse={sse}
        onReset={() => {
          setSelected(null)
          act('Reset', () => api.reset(false))
        }}
        onHardReset={() => {
          setSelected(null)
          act('Hard reset', () => api.reset(true))
        }}
      />

      <AnimatePresence>
        {!online && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="shrink-0 overflow-hidden relative z-10"
          >
            <div className="flex items-center justify-center gap-2 h-9 bg-danger/12 border-b border-danger/30 text-danger text-[12.5px] font-medium">
              <WifiOff className="size-4" /> <span className="font-mono uppercase tracking-[0.15em]">Backend offline — retrying</span>
              <Loader2 className="size-3.5 animate-spin" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!state ? (
        <div className="flex-1 grid place-items-center text-holo/70 font-mono uppercase tracking-[0.2em] text-[12px] relative z-[2]">
          <div className="flex items-center gap-2">
            <Loader2 className="size-4 animate-spin" /> Connecting to Receipts backend…
          </div>
        </div>
      ) : (
        <main className="flex-1 min-h-0 grid gap-3 p-3 grid-cols-[minmax(300px,330px)_minmax(0,1fr)_minmax(340px,380px)] 2xl:grid-cols-[360px_minmax(0,1fr)_420px] relative z-[2]">
          {/* LEFT */}
          <div className="min-h-0 flex flex-col gap-3">
            <MoneyCard state={state} />
            <Subscriptions
              subs={state.subscriptions}
              onCancel={(id) => act('Cancel request', () => api.cancelRequest(id))}
            />
            <Phone messages={state.messages} onAnswer={(id, a) => act('Approve', () => api.approve(id, a))} />
          </div>

          {/* CENTER */}
          <div className="min-h-0 min-w-0 flex flex-col gap-3">
            <LiveBrowser run={viewRun} />
            <Timeline run={viewRun} runs={runs} onSelect={setSelected} />
          </div>

          {/* RIGHT */}
          <div className="min-h-0 flex flex-col gap-3 overflow-y-auto scroll-thin">
            <RunControls state={state} busy={busy} learnTarget={learnTarget} act={act} />
            <Playbook rules={state.rules} freshIds={newRuleIds} onDelete={(id) => act('Delete rule', () => api.deleteRule(id))} />
            <Evals evals={state.evals} runs={runs} selectedId={viewRun?.id ?? null} onSelect={setSelected} />
          </div>
        </main>
      )}

      <Ticker logs={logs} />
      <Overlays />
      <Boot />
    </div>
  )
}
