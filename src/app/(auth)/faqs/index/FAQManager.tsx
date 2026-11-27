'use client'

import {
  CircleHelp,
  Copy,
  GripVertical,
  Link2,
  ListPlus,
  Loader2,
  Plus,
  Save,
  Search,
  Trash2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import { assignFAQPagePath, FAQ_PAGE_PATH, normalizeTargetPath } from '@/lib/faqSets.shared'
import type { FaqSet } from '@/payload-types'

type FAQDraft = {
  enabled: boolean
  faqs: { answer: string; question: string }[]
  heading: string
  id: number | null
  kind: 'branch-template' | 'standard'
  name: string
  slug: string
  targetPaths: string[]
}

const emptyDraft = (): FAQDraft => ({
  enabled: true,
  faqs: [{ answer: '', question: '' }],
  heading: 'Frequently asked questions',
  id: null,
  kind: 'standard',
  name: '',
  slug: '',
  targetPaths: [],
})

function draftFromSet(set: FaqSet): FAQDraft {
  return {
    enabled: set.enabled,
    faqs: set.faqs.map((faq) => ({ answer: faq.answer, question: faq.question })),
    heading: set.heading,
    id: set.id,
    kind: set.kind,
    name: set.name,
    slug: set.slug,
    targetPaths: (set.targetPaths || []).map((target) => target.path),
  }
}

function titleFromPath(path: string) {
  if (path === '/') return 'Home page'
  const segments = path.split('/').filter(Boolean)
  const segment = segments[segments.length - 1] || 'Page'
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => `${word.charAt(0).toUpperCase()}${word.slice(1)}`)
    .join(' ')
}

function listPageDetails(set: FaqSet) {
  if (set.kind === 'branch-template') {
    return { name: 'Branch detail pages', path: '/branches/[state]/[branchSlug]' }
  }

  const path = set.targetPaths?.[0]?.path || ''
  return {
    name: path ? titleFromPath(path) : set.name.replace(/\s+FAQs?$/i, ''),
    path: path || 'Not assigned',
  }
}

export function FAQManager() {
  const [faqSets, setFAQSets] = useState<FaqSet[]>([])
  const [draft, setDraft] = useState<FAQDraft>(emptyDraft)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [query, setQuery] = useState('')

  const loadFAQSets = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/faqs', { cache: 'no-store' })
      const payload = (await response.json().catch(() => null)) as {
        faqSets?: FaqSet[]
        message?: string
      } | null
      if (!response.ok) throw new Error(payload?.message || 'Could not load FAQ sets.')
      setFAQSets(payload?.faqSets || [])
    } catch (error) {
      showErrorToast({
        description: error instanceof Error ? error.message : 'Could not load FAQ sets.',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadFAQSets()
  }, [loadFAQSets])

  const filteredSets = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return normalized
      ? faqSets.filter((set) =>
          `${set.name} ${set.slug} ${set.heading}`.toLowerCase().includes(normalized),
        )
      : faqSets
  }, [faqSets, query])

  function updateFAQ(index: number, field: 'answer' | 'question', value: string) {
    setDraft((current) => ({
      ...current,
      faqs: current.faqs.map((faq, faqIndex) =>
        faqIndex === index ? { ...faq, [field]: value } : faq,
      ),
    }))
  }

  async function save() {
    setSaving(true)
    try {
      const response = await fetch('/api/faqs', {
        body: JSON.stringify(draft),
        headers: { 'Content-Type': 'application/json' },
        method: draft.id ? 'PUT' : 'POST',
      })
      const payload = (await response.json().catch(() => null)) as {
        faqSet?: FaqSet
        message?: string
      } | null
      if (!response.ok || !payload?.faqSet) {
        throw new Error(payload?.message || 'Could not save the FAQ set.')
      }

      setDraft(draftFromSet(payload.faqSet))
      await loadFAQSets()
      showSuccessToast({ description: 'The FAQ set is ready to use.' })
    } catch (error) {
      showErrorToast({
        description: error instanceof Error ? error.message : 'Could not save the FAQ set.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!draft.id || !window.confirm(`Delete “${draft.name}”? This cannot be undone.`)) return
    setDeleting(true)
    try {
      const response = await fetch(`/api/faqs?id=${draft.id}`, { method: 'DELETE' })
      const payload = (await response.json().catch(() => null)) as { message?: string } | null
      if (!response.ok) throw new Error(payload?.message || 'Could not delete the FAQ set.')
      setDraft(emptyDraft())
      await loadFAQSets()
      showSuccessToast({ description: 'FAQ set deleted.' })
    } catch (error) {
      showErrorToast({
        description: error instanceof Error ? error.message : 'Could not delete the FAQ set.',
      })
    } finally {
      setDeleting(false)
    }
  }

  function cloneSet() {
    setDraft((current) => ({
      ...current,
      id: null,
      kind: 'standard',
      name: `${current.name} copy`,
      slug: '',
    }))
  }

  const complete = Boolean(
    draft.name.trim() &&
    draft.heading.trim() &&
    draft.faqs.length &&
    draft.faqs.every((faq) => faq.question.trim() && faq.answer.trim()),
  )

  return (
    <div className="grid h-[calc(100vh-10rem)] min-h-[600px] grid-cols-[18rem_minmax(0,1fr)] overflow-hidden rounded-xl border border-[#dfe5eb] bg-white shadow-[0_10px_35px_rgba(35,54,77,0.06)]">
      <aside className="flex min-h-0 flex-col overflow-hidden border-r border-[#dfe5eb] bg-[#fbfcfd]">
        <div className="shrink-0 space-y-2.5 border-b border-[#dfe5eb] p-4">
          <button
            className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#17816f] text-sm font-semibold text-white shadow-sm transition hover:bg-[#126d5e]"
            onClick={() => setDraft(emptyDraft())}
            type="button"
          >
            <Plus className="h-4 w-4" /> New FAQ set
          </button>
          <label className="flex h-10 items-center gap-2 rounded-md border border-[#cfd8e3] bg-white px-3 transition focus-within:border-[#287f71] focus-within:ring-2 focus-within:ring-[#287f71]/10">
            <Search className="h-4 w-4 text-[#748195]" />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search FAQ sets"
              value={query}
            />
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-[#287f71]" />
            </div>
          ) : filteredSets.length ? (
            filteredSets.map((set) => {
              const page = listPageDetails(set)
              return (
                <button
                  className={`group relative mb-1 w-full rounded-md px-3 py-2.5 text-left transition ${draft.id === set.id ? 'bg-[#e5f1ee] shadow-[inset_0_0_0_1px_rgba(40,127,113,0.08)]' : 'hover:bg-white hover:shadow-sm'}`}
                  key={set.id}
                  onClick={() => setDraft(draftFromSet(set))}
                  type="button"
                >
                  <span className="flex items-center justify-between gap-2 text-sm font-semibold text-[#29364d]">
                    <span className="truncate">{page.name}</span>
                    {draft.id === set.id ? (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#17816f]" />
                    ) : null}
                  </span>
                  <span className="mt-1 block truncate text-xs text-[#748195]" title={page.path}>
                    {page.path}
                  </span>
                </button>
              )
            })
          ) : (
            <p className="p-6 text-center text-sm text-[#748195]">No FAQ sets found.</p>
          )}
        </div>
      </aside>

      <main className="min-h-0 overflow-y-auto overscroll-contain bg-[#f7f9fa] p-5 lg:p-6">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="flex items-center gap-2 text-2xl font-bold tracking-[-0.02em] text-[#253047]">
                <CircleHelp className="h-5 w-5 text-[#287f71]" />
                {draft.id ? draft.name : 'Create FAQ set'}
              </h2>
              <p className="mt-1 text-sm text-[#748195]">
                Reuse this set in blogs, Payload pages, or an assigned AEO page path.
              </p>
            </div>
            <div className="flex gap-2">
              {draft.id ? (
                <>
                  <button
                    className="inline-flex h-10 items-center gap-2 rounded-md border border-[#cfd8e3] bg-white px-3.5 text-sm font-semibold text-[#40516a] transition hover:border-[#aebac8]"
                    onClick={cloneSet}
                    type="button"
                  >
                    <Copy className="h-4 w-4" /> Clone
                  </button>
                  <button
                    className="inline-flex h-10 items-center gap-2 rounded-md border border-[#efc7c9] bg-white px-3.5 text-sm font-semibold text-[#b71920] transition hover:bg-[#fff7f7]"
                    disabled={deleting}
                    onClick={remove}
                    type="button"
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </>
              ) : null}
              <button
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#17816f] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#126d5e] disabled:opacity-50"
                disabled={!complete || saving}
                onClick={save}
                type="button"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save
              </button>
            </div>
          </div>

          <section className="rounded-xl border border-[#e0e6ec] bg-white p-5 shadow-[0_4px_16px_rgba(35,54,77,0.04)]">
            <div className="mb-4 flex items-center gap-2.5 border-b border-[#edf0f3] pb-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8f4f1] text-[#17816f]">
                <CircleHelp className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-[#29364d]">General details</h3>
                <p className="text-xs text-[#748195]">Name and configure this reusable FAQ set.</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <TextInput
                label="Internal name"
                maxLength={160}
                onChange={(name) => setDraft((current) => ({ ...current, name }))}
                placeholder="Sell Gold FAQs"
                value={draft.name}
              />
              <TextInput
                label="Slug (generated if blank)"
                maxLength={160}
                onChange={(slug) => setDraft((current) => ({ ...current, slug }))}
                placeholder="sell-gold-faqs"
                value={draft.slug}
              />
              <TextInput
                label="Public section heading"
                maxLength={300}
                onChange={(heading) => setDraft((current) => ({ ...current, heading }))}
                value={draft.heading}
              />
              <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
                Set type
                <select
                  className="h-10 rounded-md border border-[#cfd8e3] bg-white px-3 font-normal outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10"
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      kind: event.target.value as FAQDraft['kind'],
                    }))
                  }
                  value={draft.kind}
                >
                  <option value="standard">Reusable page/blog set</option>
                  <option value="branch-template">Default branch template</option>
                </select>
              </label>
              <label className="mt-1 flex w-fit cursor-pointer items-center gap-2.5 text-sm font-medium text-[#40516a] md:col-span-2">
                <input
                  className="peer sr-only"
                  checked={draft.enabled}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, enabled: event.target.checked }))
                  }
                  type="checkbox"
                />
                <span className="relative h-5 w-9 rounded-full bg-[#c7d0da] transition peer-checked:bg-[#1e9a7d] after:absolute after:left-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow-sm after:transition-transform peer-checked:after:translate-x-4" />
                Enabled and available on the website
              </label>
            </div>
          </section>

          {draft.kind === 'branch-template' ? (
            <section className="rounded-xl border border-[#9ed3c6] bg-[#f4faf8] p-4 text-xs leading-5 text-[#40516a] shadow-[0_4px_16px_rgba(35,54,77,0.03)]">
              <strong className="text-[#287f71]">Dynamic branch template</strong>
              <p>
                One enabled template serves every branch page. Available variables:{' '}
                <code>{'{{branch}}'}</code>, <code>{'{{city}}'}</code>, <code>{'{{area}}'}</code>,{' '}
                <code>{'{{state}}'}</code>, <code>{'{{address}}'}</code>,{' '}
                <code>{'{{pincode}}'}</code>, <code>{'{{timings}}'}</code> and{' '}
                <code>{'{{branchId}}'}</code>.
              </p>
            </section>
          ) : (
            <TargetPaths
              onChange={(targetPaths) => setDraft((current) => ({ ...current, targetPaths }))}
              value={draft.targetPaths}
            />
          )}

          <section className="overflow-hidden rounded-xl border border-[#e0e6ec] bg-white shadow-[0_4px_16px_rgba(35,54,77,0.04)]">
            <div className="flex items-center justify-between gap-4 border-b border-[#e7ebef] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8f4f1] text-[#17816f]">
                  <ListPlus className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-[#29364d]">FAQ items</h3>
                  <p className="text-xs text-[#748195]">Add clear questions and concise answers.</p>
                </div>
              </div>
              <button
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#17816f] disabled:opacity-40"
                disabled={draft.faqs.length >= 50}
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    faqs: [...current.faqs, { answer: '', question: '' }],
                  }))
                }
                type="button"
              >
                <Plus className="h-4 w-4" /> Add question
              </button>
            </div>
            <div className="divide-y divide-[#dfe5eb]">
              {draft.faqs.map((faq, index) => (
                <article
                  className={`grid grid-cols-[auto_minmax(0,1fr)] gap-3 px-5 py-4 ${
                    index % 2 === 0 ? 'bg-[#f8f9fa]' : 'bg-[#eceff2]'
                  }`}
                  key={index}
                >
                  <div className="flex flex-col items-center gap-2 pt-0.5 text-[#9aa6b6]">
                    <GripVertical className="h-4 w-4" />
                    <span className="flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#e8f4f1] px-2 text-xs font-bold text-[#17816f]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center justify-between">
                      <strong className="text-xs font-bold uppercase tracking-[0.08em] text-[#607087]">
                        Question and answer
                      </strong>
                      <button
                        aria-label={`Remove question ${index + 1}`}
                        className="rounded-md p-1.5 text-[#b71920] transition hover:bg-[#fff1f2] disabled:opacity-30"
                        disabled={draft.faqs.length === 1}
                        onClick={() =>
                          setDraft((current) => ({
                            ...current,
                            faqs: current.faqs.filter((_, faqIndex) => faqIndex !== index),
                          }))
                        }
                        type="button"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      <TextInput
                        label="Question"
                        maxLength={500}
                        onChange={(value) => updateFAQ(index, 'question', value)}
                        value={faq.question}
                      />
                      <label className="flex flex-col gap-1 text-xs font-semibold text-[#40516a]">
                        Answer
                        <textarea
                          className="h-20 resize-y rounded-md border border-[#cfd8e3] bg-white px-3 py-2 text-sm font-normal leading-5 outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10"
                          maxLength={5000}
                          onChange={(event) => updateFAQ(index, 'answer', event.target.value)}
                          value={faq.answer}
                        />
                      </label>
                    </div>
                  </div>
                </article>
              ))}
            </div>
            <button
              className="mx-3 mb-3 w-[calc(100%_-_1.5rem)] rounded-md border border-dashed border-[#9ed3c6] py-2.5 text-sm font-semibold text-[#17816f] transition hover:bg-[#f4faf8] disabled:opacity-40"
              disabled={draft.faqs.length >= 50}
              onClick={() =>
                setDraft((current) => ({
                  ...current,
                  faqs: [...current.faqs, { answer: '', question: '' }],
                }))
              }
              type="button"
            >
              + Add question
            </button>
          </section>
        </div>
      </main>
    </div>
  )
}

function TextInput({
  label,
  maxLength,
  onChange,
  placeholder,
  value,
}: {
  label: string
  maxLength: number
  onChange: (value: string) => void
  placeholder?: string
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-[#40516a]">
      {label}
      <input
        className="h-10 rounded-md border border-[#cfd8e3] bg-white px-3 text-sm font-normal outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10"
        maxLength={maxLength}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        value={value}
      />
    </label>
  )
}

function TargetPaths({
  onChange,
  value,
}: {
  onChange: (paths: string[]) => void
  value: string[]
}) {
  return (
    <section className="rounded-xl border border-[#e0e6ec] bg-white p-5 shadow-[0_4px_16px_rgba(35,54,77,0.04)]">
      <div className="mb-4 flex items-center gap-2.5 border-b border-[#edf0f3] pb-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#e8f4f1] text-[#17816f]">
          <Link2 className="h-4 w-4" />
        </span>
        <div>
          <strong className="text-sm text-[#40516a]">Assigned AEO page paths</strong>
          <p className="mt-0.5 text-xs text-[#748195]">
            Use this for hard-coded pages. Payload pages and blogs can reference the set as a
            content block.
          </p>
        </div>
      </div>
      <div className="space-y-2">
        {value.map((path, index) => (
          <div className="flex gap-2" key={index}>
            <input
              className="h-10 flex-1 rounded-md border border-[#cfd8e3] px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10"
              onChange={(event) =>
                onChange(
                  value.map((item, pathIndex) => (pathIndex === index ? event.target.value : item)),
                )
              }
              placeholder="/sell-gold"
              value={path}
            />
            <button
              aria-label={`Remove path ${index + 1}`}
              className="w-10 rounded-md border border-[#efc7c9] text-[#b71920] transition hover:bg-[#fff7f7]"
              onClick={() => onChange(value.filter((_, pathIndex) => pathIndex !== index))}
              type="button"
            >
              <Trash2 className="mx-auto h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <button
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#17816f]"
        onClick={() => onChange([...value, ''])}
        type="button"
      >
        <Plus className="h-4 w-4" /> Assign another path
      </button>
      <button
        className="ml-5 mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#17816f] disabled:text-[#9aa6b6]"
        disabled={value.some((path) => normalizeTargetPath(path) === FAQ_PAGE_PATH)}
        onClick={() => onChange(assignFAQPagePath(value))}
        type="button"
      >
        <Link2 className="h-4 w-4" /> Assign FAQ page ({FAQ_PAGE_PATH})
      </button>
    </section>
  )
}
