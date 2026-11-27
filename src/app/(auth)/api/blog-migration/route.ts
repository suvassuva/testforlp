import { spawn, type ChildProcess } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

type MigrationState = {
  created: number
  currentPost: string | null
  failed: number
  finishedAt: string | null
  mediaFailed: number
  mediaUploaded: number
  phase: string
  pid: number
  processed: number
  startedAt: string
  status: 'idle' | 'running' | 'completed' | 'failed'
  totalPosts: number
  updated: number
  updatedAt: string
}

declare global {
  var wordpressMigrationProcesses: Set<ChildProcess> | undefined
}

const reportDirectory = path.resolve(process.cwd(), 'migration-reports')
const progressFile = path.join(reportDirectory, 'wordpress-import-progress.log')
const stateFile = path.join(reportDirectory, 'wordpress-import-state.json')
const processes = (globalThis.wordpressMigrationProcesses ??= new Set())

export async function GET() {
  if (!(await isAuthenticated())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await readMigrationStatus())
}

export async function POST(request: Request) {
  if (!(await isAuthenticated())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const current = await readMigrationStatus()
  const hasActiveChild = Array.from(processes).some((child) => child.exitCode === null)
  if (current.state.status === 'running' || hasActiveChild) {
    return NextResponse.json({ error: 'A migration is already running.', ...current }, { status: 409 })
  }

  const body = (await request.json().catch(() => ({}))) as {
    mode?: 'full' | 'test'
    scope?: 'all' | 'published'
    skipMedia?: boolean
  }
  const scriptArgs = [path.resolve(process.cwd(), 'scripts/migrate-wordpress.ts'), '--apply']
  if (body.mode === 'test') scriptArgs.push('--limit=1')
  scriptArgs.push(body.scope === 'all' ? '--status=any' : '--status=publish')
  if (body.skipMedia) scriptArgs.push('--skip-media')

  const child = spawn(
    process.execPath,
    [path.resolve(process.cwd(), 'node_modules/tsx/dist/cli.mjs'), ...scriptArgs],
    {
      cwd: process.cwd(),
      env: { ...process.env, NODE_OPTIONS: '--no-deprecation' },
      stdio: 'ignore',
      windowsHide: true,
    },
  )
  processes.add(child)
  child.once('exit', () => processes.delete(child))

  const now = new Date().toISOString()
  const startingState: MigrationState = {
    created: 0,
    currentPost: null,
    failed: 0,
    finishedAt: null,
    mediaFailed: 0,
    mediaUploaded: 0,
    phase: 'Starting migration process',
    pid: child.pid || 0,
    processed: 0,
    startedAt: now,
    status: 'running',
    totalPosts: body.mode === 'test' ? 1 : 0,
    updated: 0,
    updatedAt: now,
  }
  await mkdir(reportDirectory, { recursive: true })
  await Promise.all([
    writeFile(stateFile, JSON.stringify(startingState, null, 2)),
    writeFile(progressFile, '[dashboard] Migration process started. WordPress access is GET-only.\n'),
  ])

  return NextResponse.json({ message: 'Migration started.', pid: child.pid }, { status: 202 })
}

export async function DELETE() {
  if (!(await isAuthenticated())) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const current = await readMigrationStatus()
  if (current.state.status !== 'running' || !isProcessRunning(current.state.pid)) {
    return NextResponse.json({ error: 'No migration is currently running.' }, { status: 409 })
  }

  process.kill(current.state.pid, 'SIGTERM')
  const stoppedState: MigrationState = {
    ...current.state,
    currentPost: null,
    finishedAt: new Date().toISOString(),
    phase: 'Migration stopped by administrator. It can be restarted safely.',
    status: 'failed',
    updatedAt: new Date().toISOString(),
  }
  await Promise.all([
    writeFile(stateFile, JSON.stringify(stoppedState, null, 2)),
    writeFile(progressFile, `${current.logs.join('\n')}\n[dashboard] Migration stopped by administrator.\n`),
  ])

  return NextResponse.json({ message: 'Migration stopped.', state: stoppedState })
}

async function isAuthenticated() {
  const cookieStore = await cookies()
  return Boolean(parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))
}

async function readMigrationStatus() {
  const [storedState, logText] = await Promise.all([
    readJSON<MigrationState>(stateFile),
    readFile(progressFile, 'utf8').catch(() => ''),
  ])
  const state = storedState || idleState()

  if (state.status === 'running' && !isProcessRunning(state.pid)) {
    state.status = 'failed'
    state.phase = 'The migration process stopped before completion.'
    state.finishedAt = new Date().toISOString()
  }

  return {
    logs: logText.split(/\r?\n/).filter(Boolean).slice(-150),
    state,
  }
}

async function readJSON<T>(filename: string): Promise<T | null> {
  try {
    return JSON.parse(await readFile(filename, 'utf8')) as T
  } catch {
    return null
  }
}

function isProcessRunning(pid: number) {
  if (!pid) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function idleState(): MigrationState {
  return {
    created: 0,
    currentPost: null,
    failed: 0,
    finishedAt: null,
    mediaFailed: 0,
    mediaUploaded: 0,
    phase: 'No migration has been run yet.',
    pid: 0,
    processed: 0,
    startedAt: '',
    status: 'idle',
    totalPosts: 0,
    updated: 0,
    updatedAt: '',
  }
}
