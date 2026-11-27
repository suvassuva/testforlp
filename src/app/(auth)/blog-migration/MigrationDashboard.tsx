'use client'

import { AlertTriangle, CheckCircle2, Database, LoaderCircle } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

type State = {
  created: number
  currentPost: string | null
  failed: number
  finishedAt: string | null
  mediaFailed: number
  mediaUploaded: number
  phase: string
  processed: number
  startedAt: string
  status: 'idle' | 'running' | 'completed' | 'failed'
  totalPosts: number
  updated: number
  updatedAt: string
}

type StatusResponse = { logs: string[]; state: State }

export function MigrationDashboard() {
  const [status, setStatus] = useState<StatusResponse | null>(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  const [skipMedia, setSkipMedia] = useState(false)
  const [scope, setScope] = useState<'all' | 'published'>('published')

  const refresh = useCallback(async () => {
    const response = await fetch('/api/blog-migration', { cache: 'no-store' })
    if (!response.ok) throw new Error('Could not load migration status.')
    setStatus((await response.json()) as StatusResponse)
  }, [])

  useEffect(() => {
    void refresh().catch((reason: Error) => setError(reason.message))
    const timer = window.setInterval(() => {
      void refresh().catch((reason: Error) => setError(reason.message))
    }, 1500)
    return () => window.clearInterval(timer)
  }, [refresh])

  async function start(mode: 'full' | 'test') {
    setStarting(true)
    setError('')
    try {
      const response = await fetch('/api/blog-migration', {
        body: JSON.stringify({ mode, scope, skipMedia }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Could not start migration.')
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    } finally {
      setStarting(false)
    }
  }

  async function stop() {
    setError('')
    try {
      const response = await fetch('/api/blog-migration', { method: 'DELETE' })
      const result = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(result.error || 'Could not stop migration.')
      await refresh()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason))
    }
  }

  const state = status?.state
  const running = state?.status === 'running'
  const percent = state?.totalPosts
    ? Math.min(100, Math.round((state.processed / state.totalPosts) * 100))
    : 0

  return (
    <div className="space-y-5">
      <section className="bg-white p-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-start">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-[#29364d]">
              <Database className="h-5 w-5" />
              <h2 className="text-base font-bold">WordPress to Payload</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-[#667085]">
              WordPress is read-only. The migration uses REST GET requests and writes posts, categories,
              and media only to this website&apos;s local Payload database and media folder.
            </p>
            <p className="mt-2 text-sm font-medium text-[#536173]">
              Images are downloaded with their filename and alt text, then saved to this website&apos;s
              Payload media library. The old URL is used only while copying the image.
            </p>
          </div>

          <div className="flex min-w-fit flex-col gap-3">
            <div className="space-y-2 text-sm text-[#536173]">
              <label className="flex items-center gap-2">
                <input
                  checked={scope === 'published'}
                  disabled={running || starting}
                  name="migration-scope"
                  onChange={() => setScope('published')}
                  type="radio"
                />
                Published posts only
              </label>
              <label className="flex items-center gap-2">
                <input
                  checked={scope === 'all'}
                  disabled={running || starting}
                  name="migration-scope"
                  onChange={() => setScope('all')}
                  type="radio"
                />
                Published posts and drafts
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#536173]">
              <input
                checked={skipMedia}
                disabled={running || starting}
                onChange={(event) => setSkipMedia(event.target.checked)}
                type="checkbox"
              />
              Skip image downloads
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                className="rounded-md bg-[#edf0f3] px-4 py-2 text-sm font-semibold text-[#40516a] disabled:opacity-50"
                disabled={running || starting}
                onClick={() => void start('test')}
                type="button"
              >
                Test 1 post
              </button>
              <button
                className="rounded-md bg-[#a30d18] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                disabled={running || starting}
                onClick={() => void start('full')}
                type="button"
              >
                {running ? 'Migration running…' : 'Start full migration'}
              </button>
              {running ? (
                <button
                  className="rounded-md bg-[#29364d] px-4 py-2 text-sm font-semibold text-white"
                  onClick={() => void stop()}
                  type="button"
                >
                  Stop migration
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="flex items-center gap-2 bg-[#fff0f0] px-4 py-3 text-sm text-[#9b1c24]">
          <AlertTriangle className="h-4 w-4" /> {error}
        </div>
      ) : null}

      <section className="bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-[#29364d]">{state?.phase || 'Loading status…'}</p>
            {state?.currentPost ? (
              <p className="mt-1 max-w-3xl truncate text-xs text-[#667085]">Current: {state.currentPost}</p>
            ) : null}
          </div>
          <StatusLabel status={state?.status || 'idle'} />
        </div>

        <div className="mt-4 h-2 overflow-hidden bg-[#edf0f3]">
          <div className="h-full bg-[#b7101b] transition-all duration-500" style={{ width: `${percent}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-xs text-[#667085]">
          <span>{state?.processed || 0} of {state?.totalPosts || 0} posts</span>
          <span>{percent}%</span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Metric label="Created" value={state?.created || 0} />
          <Metric label="Updated" value={state?.updated || 0} />
          <Metric label="Post failures" value={state?.failed || 0} warning />
          <Metric label="Images saved" value={state?.mediaUploaded || 0} />
          <Metric label="Image failures" value={state?.mediaFailed || 0} warning />
          <Metric label="Remaining" value={Math.max(0, (state?.totalPosts || 0) - (state?.processed || 0))} />
        </div>
      </section>

      <section className="bg-[#18202c] p-5 text-white">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-bold">Live migration log</h2>
          <span className="text-xs text-[#9ca8b7]">Refreshes every 1.5 seconds</span>
        </div>
        <div className="max-h-[420px] overflow-auto font-mono text-xs leading-6 text-[#d6dce5]">
          {status?.logs.length ? status.logs.map((line, index) => <div key={`${index}-${line}`}>{line}</div>) : 'No log entries yet.'}
        </div>
      </section>
    </div>
  )
}

function Metric({ label, value, warning = false }: { label: string; value: number; warning?: boolean }) {
  return (
    <div className="bg-[#f5f6f8] px-4 py-3">
      <p className="text-xs text-[#667085]">{label}</p>
      <p className={`mt-1 text-xl font-bold ${warning && value ? 'text-[#a30d18]' : 'text-[#29364d]'}`}>{value}</p>
    </div>
  )
}

function StatusLabel({ status }: { status: State['status'] }) {
  const content = {
    completed: { icon: CheckCircle2, label: 'Completed', style: 'bg-[#e8f5ef] text-[#287f71]' },
    failed: { icon: AlertTriangle, label: 'Needs review', style: 'bg-[#fff0f0] text-[#9b1c24]' },
    idle: { icon: Database, label: 'Ready', style: 'bg-[#edf0f3] text-[#536173]' },
    running: { icon: LoaderCircle, label: 'Running', style: 'bg-[#fff5dc] text-[#8a5a00]' },
  }[status]
  const Icon = content.icon
  return (
    <span className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-bold ${content.style}`}>
      <Icon className={`h-4 w-4 ${status === 'running' ? 'animate-spin' : ''}`} /> {content.label}
    </span>
  )
}
