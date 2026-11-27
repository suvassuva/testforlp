'use client'

import {
  Braces,
  Check,
  Code2,
  Eye,
  FileSearch,
  Globe2,
  ImageIcon,
  Loader2,
  Plus,
  Save,
  Search,
  Share2,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { showSuccessToast } from '@/lib/appToast'
import type { StaticSeoEntry } from '@/lib/staticSeo'
import { STATIC_SEO_ROUTES } from '@/lib/staticSeoRoutes'

type Tab = 'search' | 'social' | 'advanced' | 'scripts'
type Draft = Omit<StaticSeoEntry, 'customLinkTags' | 'customMeta' | 'customMetaTags' | 'id' | 'updatedAt'> & {
  customLinkTags: string
  customMeta: string
  customMetaTags: string
  id: number | null
}

const emptyDraft: Draft = {
  bodyScript: '',
  articleModifiedTime: '',
  articlePublishedTime: '',
  canonicalUrl: '',
  customLinkTags: '[]',
  customMeta: '{}',
  customMetaTags: '[]',
  description: '',
  enabled: true,
  headScript: '',
  id: null,
  keywords: '',
  label: '',
  metaTitle: '',
  noArchive: false,
  noImageIndex: false,
  noSnippet: false,
  openGraphDescription: '',
  openGraphImage: '',
  openGraphImageAlt: '',
  openGraphImageHeight: null,
  openGraphImageType: '',
  openGraphImageWidth: null,
  openGraphLocale: '',
  openGraphSiteName: '',
  openGraphTitle: '',
  openGraphType: '',
  openGraphUpdatedTime: '',
  path: '',
  robotsContent: '',
  robotsFollow: true,
  robotsIndex: true,
  schemaMarkup: '',
  twitterDescription: '',
  twitterData1: '',
  twitterImage: '',
  twitterLabel1: '',
  twitterTitle: '',
}

function draftFromEntry(entry: StaticSeoEntry): Draft {
  return {
    ...entry,
    customLinkTags: JSON.stringify(entry.customLinkTags, null, 2),
    customMeta: JSON.stringify(entry.customMeta, null, 2),
    customMetaTags: JSON.stringify(entry.customMetaTags, null, 2),
  }
}

function draftForRoute(route: { label: string; path: string }, entry?: StaticSeoEntry): Draft {
  return entry ? draftFromEntry(entry) : { ...emptyDraft, label: route.label, path: route.path }
}

export function SeoManager() {
  const [entries, setEntries] = useState<StaticSeoEntry[]>([])
  const [draft, setDraft] = useState<Draft>({ ...emptyDraft, label: 'Home page', path: '/' })
  const [activeTab, setActiveTab] = useState<Tab>('search')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploadingOgImage, setUploadingOgImage] = useState(false)
  const [notice, setNotice] = useState<{ kind: 'error'; text: string } | null>(null)
  const [query, setQuery] = useState('')
  const [adding, setAdding] = useState(false)
  const [previewOpen, setPreviewOpen] = useState(false)

  const loadEntries = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch('/api/seo', { cache: 'no-store' })
      const payload = (await response.json()) as { entries?: StaticSeoEntry[]; message?: string }
      if (!response.ok) throw new Error(payload.message || 'Could not load SEO settings.')
      const nextEntries = payload.entries || []
      setEntries(nextEntries)
      setDraft((current) => {
        const match = nextEntries.find((entry) => entry.path === current.path)
        return match ? draftFromEntry(match) : current
      })
    } catch (error) {
      setNotice({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Could not load SEO settings.',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadEntries()
  }, [loadEntries])

  const pages = useMemo(() => {
    const registry = STATIC_SEO_ROUTES.map((route) => ({
      ...route,
      entry: entries.find((entry) => entry.path === route.path),
    }))
    const custom = entries
      .filter((entry) => !STATIC_SEO_ROUTES.some((route) => route.path === entry.path))
      .map((entry) => ({ entry, label: entry.label, path: entry.path }))
    return [...registry, ...custom].filter((page) =>
      `${page.label} ${page.path}`.toLowerCase().includes(query.trim().toLowerCase()),
    )
  }, [entries, query])

  const previewDraft = useMemo(() => {
    if (draft.path === '*') return draft
    const defaults = entries.find((entry) => entry.path === '*' && entry.enabled)
    if (!defaults) return draft
    const merged = { ...draft }
    const inheritedTextFields: Array<
      keyof Pick<
        Draft,
        | 'bodyScript'
        | 'articleModifiedTime'
        | 'articlePublishedTime'
        | 'canonicalUrl'
        | 'description'
        | 'headScript'
        | 'keywords'
        | 'metaTitle'
        | 'openGraphDescription'
        | 'openGraphImage'
        | 'openGraphImageAlt'
        | 'openGraphImageType'
        | 'openGraphLocale'
        | 'openGraphSiteName'
        | 'openGraphTitle'
        | 'openGraphType'
        | 'openGraphUpdatedTime'
        | 'robotsContent'
        | 'schemaMarkup'
        | 'twitterData1'
        | 'twitterDescription'
        | 'twitterImage'
        | 'twitterLabel1'
        | 'twitterTitle'
      >
    > = [
      'bodyScript',
      'articleModifiedTime',
      'articlePublishedTime',
      'canonicalUrl',
      'description',
      'headScript',
      'keywords',
      'metaTitle',
      'openGraphDescription',
      'openGraphImage',
      'openGraphImageAlt',
      'openGraphImageType',
      'openGraphLocale',
      'openGraphSiteName',
      'openGraphTitle',
      'openGraphType',
      'openGraphUpdatedTime',
      'robotsContent',
      'schemaMarkup',
      'twitterData1',
      'twitterDescription',
      'twitterImage',
      'twitterLabel1',
      'twitterTitle',
    ]
    for (const field of inheritedTextFields) {
      if (!merged[field]) merged[field] = defaults[field]
    }
    if (!draft.openGraphImageWidth && merged.openGraphImage === defaults.openGraphImage) {
      merged.openGraphImageWidth = defaults.openGraphImageWidth
    }
    if (!draft.openGraphImageHeight && merged.openGraphImage === defaults.openGraphImage) {
      merged.openGraphImageHeight = defaults.openGraphImageHeight
    }
    merged.customMeta = JSON.stringify(
      {
        ...defaults.customMeta,
        ...safeJsonObject(draft.customMeta),
      },
      null,
      2,
    )
    merged.customMetaTags = JSON.stringify(
      [...defaults.customMetaTags, ...safeJsonArray(draft.customMetaTags)],
      null,
      2,
    )
    merged.customLinkTags = JSON.stringify(
      [...defaults.customLinkTags, ...safeJsonArray(draft.customLinkTags)],
      null,
      2,
    )
    return merged
  }, [draft, entries])

  function update<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }))
  }

  function choosePage(page: { entry?: StaticSeoEntry; label: string; path: string }) {
    setDraft(draftForRoute(page, page.entry))
    setAdding(false)
    setNotice(null)
    setActiveTab('search')
  }

  async function save() {
    setSaving(true)
    setNotice(null)
    try {
      const response = await fetch('/api/seo', {
        body: JSON.stringify(draft),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const payload = (await response.json()) as { entry?: StaticSeoEntry; message?: string }
      if (!response.ok || !payload.entry)
        throw new Error(payload.message || 'Could not save SEO settings.')
      setEntries((current) => [
        ...current.filter((entry) => entry.path !== payload.entry?.path),
        payload.entry as StaticSeoEntry,
      ])
      setDraft(draftFromEntry(payload.entry))
      setAdding(false)
      showSuccessToast({ title: 'Success', description: payload.message || 'SEO settings saved.' })
    } catch (error) {
      setNotice({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Could not save SEO settings.',
      })
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    if (!draft.id || !window.confirm(`Remove the SEO override for ${draft.label}?`)) return
    const response = await fetch(`/api/seo/${draft.id}`, { method: 'DELETE' })
    const payload = (await response.json()) as { message?: string }
    if (!response.ok) {
      setNotice({ kind: 'error', text: payload.message || 'Could not remove SEO settings.' })
      return
    }
    setEntries((current) => current.filter((entry) => entry.id !== draft.id))
    const registry = STATIC_SEO_ROUTES.find((route) => route.path === draft.path)
    setDraft(registry ? draftForRoute(registry) : { ...emptyDraft, label: 'Home page', path: '/' })
    showSuccessToast({ title: 'Success', description: payload.message || 'SEO override removed.' })
  }

  async function uploadOgImage(file: File | null) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setNotice({ kind: 'error', text: 'Choose a JPG, PNG, or WebP image.' })
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setNotice({ kind: 'error', text: 'The Open Graph image must be 10 MB or smaller.' })
      return
    }

    setUploadingOgImage(true)
    setNotice(null)
    try {
      const form = new FormData()
      form.append('file', file)
      form.append(
        'alt',
        draft.openGraphImageAlt.trim() || draft.openGraphTitle.trim() || draft.label,
      )
      const response = await fetch('/api/seo/media', { body: form, method: 'POST' })
      const payload = (await response.json().catch(() => null)) as {
        image?: { alt: string; height: number; mimeType: string; url: string; width: number }
        message?: string
      } | null
      if (!response.ok || !payload?.image) {
        throw new Error(payload?.message || 'Could not upload the Open Graph image.')
      }
      setDraft((current) => ({
        ...current,
        openGraphImage: payload.image?.url || '',
        openGraphImageAlt: payload.image?.alt || current.openGraphImageAlt,
        openGraphImageHeight: payload.image?.height || null,
        openGraphImageType: payload.image?.mimeType || '',
        openGraphImageWidth: payload.image?.width || null,
      }))
      showSuccessToast({
        title: 'Success',
        description: 'Open Graph image uploaded. Save SEO to attach it to this page.',
      })
    } catch (error) {
      setNotice({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Could not upload the Open Graph image.',
      })
    } finally {
      setUploadingOgImage(false)
    }
  }

  return (
    <div className="grid gap-5 xl:grid-cols-[310px_minmax(0,1fr)]">
      <aside className="overflow-hidden rounded-xl border border-[#e4e9ee] bg-white shadow-sm">
        <div className="border-b border-[#edf0f2] p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-[#26354a]">Static pages</p>
              <p className="mt-0.5 text-xs text-[#7b899b]">
                Site defaults apply globally; blog records stay separate
              </p>
            </div>
            <button
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#287f71] text-white hover:bg-[#216b60]"
              onClick={() => {
                setAdding(true)
                setDraft({ ...emptyDraft })
              }}
              title="Add custom route"
              type="button"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <label className="mt-4 flex h-10 items-center gap-2 rounded-lg bg-[#f3f6f8] px-3">
            <Search className="h-4 w-4 text-[#8290a1]" />
            <input
              className="w-full bg-transparent text-sm outline-none placeholder:text-[#9ba7b5]"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Find a page"
              value={query}
            />
          </label>
        </div>

        <div className="max-h-[calc(100vh-260px)] overflow-y-auto p-2">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-sm text-[#7b899b]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading SEO records
            </div>
          ) : (
            pages.map((page) => {
              const active = !adding && page.path === draft.path
              return (
                <button
                  className={`mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left transition ${
                    active ? 'bg-[#e8f4f1] text-[#216b60]' : 'hover:bg-[#f5f7f9]'
                  }`}
                  key={page.path}
                  onClick={() => choosePage(page)}
                  type="button"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-white' : 'bg-[#f0f3f6]'}`}
                  >
                    <FileSearch className="h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm">{page.label}</strong>
                    <span className="block truncate text-xs text-[#8390a0]">{page.path}</span>
                  </span>
                  {page.entry ? <Check className="h-4 w-4 text-[#287f71]" /> : null}
                </button>
              )
            })
          )}
        </div>
      </aside>

      <section className="overflow-hidden rounded-xl border border-[#e4e9ee] bg-white shadow-sm">
        <div className="flex flex-col gap-4 border-b border-[#edf0f2] px-5 py-4 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <Globe2 className="h-5 w-5 text-[#287f71]" />
              <h2 className="truncate text-lg font-bold text-[#26354a]">
                {adding ? 'Add static route' : draft.label}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#7b899b]">
              {draft.path === '*'
                ? 'Applied once across every public page, including blogs and dynamic routes'
                : 'Server-rendered metadata with site and code defaults as fallback'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="flex h-10 items-center gap-2 rounded-lg border border-[#b8c6d2] px-3 text-sm font-semibold text-[#40516a] hover:bg-[#f4f7f9]"
              onClick={() => setPreviewOpen(true)}
              type="button"
            >
              <Eye className="h-4 w-4" /> Preview
            </button>
            {draft.id ? (
              <button
                className="flex h-10 items-center gap-2 rounded-lg border border-red-200 px-3 text-sm font-semibold text-red-700 hover:bg-red-50"
                onClick={() => void remove()}
                type="button"
              >
                <Trash2 className="h-4 w-4" /> Remove
              </button>
            ) : null}
            <button
              className="flex h-10 items-center gap-2 rounded-lg bg-[#287f71] px-4 text-sm font-bold text-white hover:bg-[#216b60] disabled:opacity-60"
              disabled={saving}
              onClick={() => void save()}
              type="button"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save SEO
            </button>
          </div>
        </div>

        {notice ? (
          <div className="mx-5 mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
            {notice.text}
          </div>
        ) : null}

        <div className="border-b border-[#edf0f2] px-5 pt-4">
          <div className="flex gap-1 overflow-x-auto">
            {(
              [
                ['search', Search, 'Search'],
                ['social', Share2, 'Social'],
                ['advanced', Braces, 'Advanced'],
                ['scripts', Code2, 'Scripts'],
              ] as const
            ).map(([tab, Icon, label]) => (
              <button
                className={`flex h-10 items-center gap-2 border-b-2 px-4 text-sm font-semibold ${activeTab === tab ? 'border-[#287f71] text-[#287f71]' : 'border-transparent text-[#718095]'}`}
                key={tab}
                onClick={() => setActiveTab(tab)}
                type="button"
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 md:p-7">
          <div className="mb-6 grid gap-4 md:grid-cols-2">
            <Field label="Page label">
              <Input
                disabled={!adding && Boolean(draft.id)}
                onChange={(value) => update('label', value)}
                value={draft.label}
              />
            </Field>
            <Field
              hint="Use * for site defaults. Individual article SEO is managed in Blog Posts."
              label="Route path"
            >
              <Input
                disabled={!adding && Boolean(draft.id)}
                onChange={(value) => update('path', value)}
                placeholder="/services"
                value={draft.path}
              />
            </Field>
          </div>

          {activeTab === 'search' ? <SearchFields draft={draft} update={update} /> : null}
          {activeTab === 'social' ? (
            <SocialFields
              draft={draft}
              onImageRemove={() =>
                setDraft((current) => ({
                  ...current,
                  openGraphImage: '',
                  openGraphImageAlt: '',
                  openGraphImageHeight: null,
                  openGraphImageType: '',
                  openGraphImageWidth: null,
                }))
              }
              onImageUpload={(file) => void uploadOgImage(file)}
              update={update}
              uploading={uploadingOgImage}
            />
          ) : null}
          {activeTab === 'advanced' ? <AdvancedFields draft={draft} update={update} /> : null}
          {activeTab === 'scripts' ? <ScriptFields draft={draft} update={update} /> : null}
        </div>
      </section>
      {previewOpen ? (
        <SeoPreviewModal draft={previewDraft} onClose={() => setPreviewOpen(false)} />
      ) : null}
    </div>
  )
}

function safeJsonObject(value: string) {
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {}
  } catch {
    return {}
  }
}

function safeJsonArray(value: string) {
  try {
    const parsed = JSON.parse(value)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function SeoPreviewModal({ draft, onClose }: { draft: Draft; onClose: () => void }) {
  const canonical =
    draft.canonicalUrl ||
    `https://www.atticagoldcompany.com${draft.path === '*' || draft.path === '/' ? '' : draft.path}`
  const title = draft.metaTitle || draft.label || 'Page code title'
  const description =
    draft.description || 'This page will use the description currently defined in code.'
  const ogTitle = draft.openGraphTitle || title
  const ogDescription = draft.openGraphDescription || description
  const twitterTitle = draft.twitterTitle || ogTitle
  const twitterDescription = draft.twitterDescription || ogDescription
  const twitterImage = draft.twitterImage || draft.openGraphImage
  const robots = [
    draft.robotsIndex ? 'index' : 'noindex',
    draft.robotsFollow ? 'follow' : 'nofollow',
    draft.noArchive ? 'noarchive' : '',
    draft.noSnippet ? 'nosnippet' : '',
    draft.noImageIndex ? 'noimageindex' : '',
  ].filter(Boolean)
  let schemaStatus = 'Not configured'
  let parsedSchema: unknown = null
  if (draft.schemaMarkup) {
    try {
      parsedSchema = JSON.parse(draft.schemaMarkup)
      schemaStatus = 'Valid JSON-LD'
    } catch {
      schemaStatus = 'Invalid JSON-LD — saving will be blocked'
    }
  }
  const customMeta = safeJsonObject(draft.customMeta)

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#17202d]/70 p-3 backdrop-blur-sm">
      <div className="flex max-h-[95vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-[#f5f7f9] shadow-2xl">
        <header className="flex items-center gap-4 border-b border-[#e0e6eb] bg-white px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e8f4f1] text-[#287f71]">
            <Eye className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold text-[#26354a]">
              SEO preview · {draft.label}
            </h2>
            <p className="truncate text-xs text-[#7b899b]">
              {draft.path} · current unsaved values included
            </p>
          </div>
          <button
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#637286] hover:bg-[#f0f3f6]"
            onClick={onClose}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="space-y-5">
            <PreviewPanel eyebrow="Google search" title="Search result preview">
              <p className="truncate text-sm text-[#18733b]">{canonical}</p>
              <p className="mt-1 text-xl leading-7 text-[#1a0dab]">{title}</p>
              <p className="mt-1 text-sm leading-6 text-[#4c5663]">{description}</p>
            </PreviewPanel>

            <PreviewPanel eyebrow="Facebook · LinkedIn · WhatsApp" title="Open Graph preview">
              <SocialCard
                description={ogDescription}
                image={draft.openGraphImage}
                imageAlt={draft.openGraphImageAlt}
                title={ogTitle}
                url={canonical}
              />
              <div className="mt-3 grid gap-2 text-xs text-[#6f7d8d] sm:grid-cols-4">
                <Detail label="Alt text" value={draft.openGraphImageAlt || 'Not set'} />
                <Detail
                  label="Width"
                  value={draft.openGraphImageWidth ? `${draft.openGraphImageWidth}px` : 'Not set'}
                />
                <Detail
                  label="Height"
                  value={draft.openGraphImageHeight ? `${draft.openGraphImageHeight}px` : 'Not set'}
                />
                <Detail label="Type" value={draft.openGraphImageType || 'Not set'} />
              </div>
            </PreviewPanel>

            <PreviewPanel eyebrow="X / Twitter" title="Large card preview">
              <SocialCard
                description={twitterDescription}
                image={twitterImage}
                imageAlt={draft.openGraphImageAlt}
                title={twitterTitle}
                url={canonical}
              />
            </PreviewPanel>
          </div>

          <div className="space-y-5">
            <PreviewPanel eyebrow="Rendered metadata" title="Applied values">
              <dl className="divide-y divide-[#edf0f2] text-sm">
                <MetaRow label="Title" value={title} />
                <MetaRow label="Description" value={description} />
                <MetaRow label="Canonical" value={canonical} />
                <MetaRow label="Keywords" value={draft.keywords || 'Uses code default / none'} />
                <MetaRow label="Robots" value={robots.join(', ')} />
                <MetaRow label="Schema" value={schemaStatus} />
                <MetaRow
                  label="Page script"
                  value={draft.headScript ? 'Configured' : 'Not configured'}
                />
                <MetaRow
                  label="Deferred script"
                  value={draft.bodyScript ? 'Configured' : 'Not configured'}
                />
              </dl>
            </PreviewPanel>

            <PreviewPanel eyebrow="Custom tags" title="Additional meta">
              {Object.keys(customMeta).length ? (
                <div className="space-y-2">
                  {Object.entries(customMeta).map(([name, value]) => (
                    <div
                      className="rounded-lg bg-[#f4f7f9] px-3 py-2 font-mono text-xs text-[#40516a]"
                      key={name}
                    >
                      &lt;meta name=&quot;{name}&quot; content=&quot;
                      {Array.isArray(value) ? value.join(', ') : String(value)}&quot; /&gt;
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[#7b899b]">No additional meta tags configured.</p>
              )}
            </PreviewPanel>

            <PreviewPanel eyebrow="Structured data" title="JSON-LD details">
              {parsedSchema ? (
                <SchemaPreview schema={parsedSchema} />
              ) : (
                <p className="text-sm text-[#7b899b]">
                  {draft.schemaMarkup
                    ? 'The JSON-LD is invalid and will not be saved.'
                    : 'No structured data configured.'}
                </p>
              )}
            </PreviewPanel>

            <div
              className={`rounded-xl border px-4 py-3 text-sm ${draft.enabled ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-amber-200 bg-amber-50 text-amber-900'}`}
            >
              {draft.enabled
                ? 'This override is enabled and will be applied after saving.'
                : 'This override is disabled; the page will continue using code defaults.'}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function PreviewPanel({
  children,
  eyebrow,
  title,
}: {
  children: React.ReactNode
  eyebrow: string
  title: string
}) {
  return (
    <section className="rounded-xl border border-[#e0e6eb] bg-white p-4 shadow-sm sm:p-5">
      <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#287f71]">{eyebrow}</p>
      <h3 className="mb-4 mt-1 font-bold text-[#26354a]">{title}</h3>
      {children}
    </section>
  )
}

function SocialCard({
  description,
  image,
  imageAlt,
  title,
  url,
}: {
  description: string
  image: string
  imageAlt: string
  title: string
  url: string
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-[#d8e0e7] bg-white">
      {image ? (
        <div
          aria-label={imageAlt || 'Social image'}
          className="aspect-[1200/630] bg-[#e9edf1] bg-cover bg-center"
          role="img"
          style={{ backgroundImage: `url(${JSON.stringify(image).slice(1, -1)})` }}
        />
      ) : (
        <div className="flex aspect-[1200/630] items-center justify-center bg-[#eef2f5] text-[#8995a5]">
          <div className="text-center">
            <ImageIcon className="mx-auto h-10 w-10" />
            <p className="mt-2 text-xs">No social image configured</p>
          </div>
        </div>
      )}
      <div className="border-t border-[#e0e6eb] bg-[#f5f7f9] p-3">
        <p className="truncate text-[11px] uppercase text-[#788595]">{previewHostname(url)}</p>
        <p className="mt-1 line-clamp-2 font-semibold leading-5 text-[#26354a]">{title}</p>
        <p className="mt-1 line-clamp-2 text-xs leading-5 text-[#657386]">{description}</p>
      </div>
    </div>
  )
}

function previewHostname(value: string) {
  try {
    return new URL(value).hostname
  } catch {
    return value || 'www.atticagoldcompany.com'
  }
}

function SchemaPreview({ schema }: { schema: unknown }) {
  const entities = schemaEntities(schema)
  const faqs = schemaFaqs(schema)
  const breadcrumbs = schemaBreadcrumbs(schema)
  const formatted = JSON.stringify(schema, null, 2)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {entities.map((entity, index) => (
          <span
            className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
            key={`${entity.type}-${index}`}
          >
            {entity.type}
            {entity.detail ? ` · ${entity.detail}` : ''}
          </span>
        ))}
      </div>

      {breadcrumbs.map((breadcrumb, index) => (
        <div className="rounded-xl border border-[#d8e0e7] bg-[#f8fafb] p-4" key={`breadcrumb-${index}`}>
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-[#287f71]">
            Breadcrumb preview
          </p>
          <nav aria-label="Breadcrumb">
            <ol className="flex flex-wrap items-center gap-2 text-sm">
              {breadcrumb.map((item, itemIndex) => (
                <li className="flex items-center gap-2" key={`${item.name}-${item.position}-${itemIndex}`}>
                  {itemIndex > 0 ? <span className="text-[#9aa5b2]">/</span> : null}
                  <span
                    className={
                      itemIndex === breadcrumb.length - 1
                        ? 'font-semibold text-[#26354a]'
                        : 'text-[#1a73e8]'
                    }
                    title={item.item || undefined}
                  >
                    {item.name}
                  </span>
                </li>
              ))}
            </ol>
          </nav>
        </div>
      ))}

      {faqs.length ? (
        <div className="overflow-hidden rounded-xl border border-[#d8e0e7] bg-white">
          <div className="border-b border-[#e6ebef] bg-[#f8fafb] px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#287f71]">
              FAQ preview · {faqs.length} question{faqs.length === 1 ? '' : 's'}
            </p>
          </div>
          <div className="divide-y divide-[#e6ebef]">
            {faqs.map((faq, index) => (
              <details className="group px-4 py-3" key={`${faq.question}-${index}`} open={index === 0}>
                <summary className="cursor-pointer font-semibold leading-6 text-[#26354a]">
                  {faq.question}
                </summary>
                <p className="mt-2 whitespace-pre-line text-sm leading-6 text-[#657386]">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      ) : null}

      <details className="group overflow-hidden rounded-lg border border-[#d8e0e7]">
        <summary className="cursor-pointer list-none bg-[#f4f7f9] px-3 py-2.5 text-sm font-semibold text-[#40516a]">
          View exact JSON-LD that will be injected
        </summary>
        <pre className="max-h-80 overflow-auto bg-[#17202d] p-4 text-xs leading-6 text-[#dce7ee]">
          {formatted}
        </pre>
      </details>
    </div>
  )
}

function schemaGraph(schema: unknown): Record<string, unknown>[] {
  if (!schema || typeof schema !== 'object') return []
  const root = schema as Record<string, unknown>
  const graph = Array.isArray(root['@graph']) ? root['@graph'] : [root]

  return graph.filter(
    (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'),
  )
}

function schemaFaqs(schema: unknown) {
  return schemaGraph(schema)
    .filter((entity) => String(entity['@type'] || '').includes('FAQPage'))
    .flatMap((entity) => (Array.isArray(entity.mainEntity) ? entity.mainEntity : []))
    .filter(
      (question): question is Record<string, unknown> =>
        Boolean(question && typeof question === 'object'),
    )
    .map((question) => {
      const acceptedAnswer =
        question.acceptedAnswer && typeof question.acceptedAnswer === 'object'
          ? (question.acceptedAnswer as Record<string, unknown>)
          : {}

      return {
        answer: String(acceptedAnswer.text || 'No answer provided'),
        question: String(question.name || 'Untitled question'),
      }
    })
}

function schemaBreadcrumbs(schema: unknown) {
  return schemaGraph(schema)
    .filter((entity) => String(entity['@type'] || '').includes('BreadcrumbList'))
    .map((entity) => (Array.isArray(entity.itemListElement) ? entity.itemListElement : []))
    .map((items) =>
      items
        .filter(
          (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'),
        )
        .map((item, index) => ({
          item: String(item.item || ''),
          name: String(item.name || `Item ${index + 1}`),
          position: Number(item.position) || index + 1,
        }))
        .sort((left, right) => left.position - right.position),
    )
    .filter((items) => items.length > 0)
}

function schemaEntities(schema: unknown) {
  return schemaGraph(schema)
    .map((item) => {
      const type = Array.isArray(item['@type'])
        ? item['@type'].map(String).join(' + ')
        : String(item['@type'] || 'Schema entity')
      const mainEntity = Array.isArray(item.mainEntity) ? item.mainEntity : []
      const breadcrumbItems = Array.isArray(item.itemListElement) ? item.itemListElement : []
      const detail =
        type.includes('FAQPage') && mainEntity.length
          ? `${mainEntity.length} question${mainEntity.length === 1 ? '' : 's'}`
          : type.includes('BreadcrumbList') && breadcrumbItems.length
            ? `${breadcrumbItems.length} item${breadcrumbItems.length === 1 ? '' : 's'}`
            : ''
      return { detail, type }
    })
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-[#f4f7f9] p-2">
      <span className="block text-[10px] uppercase tracking-wide text-[#8a97a7]">{label}</span>
      <strong className="mt-1 block truncate font-semibold text-[#40516a]">{value}</strong>
    </div>
  )
}

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[110px_1fr]">
      <dt className="font-semibold text-[#6c798a]">{label}</dt>
      <dd className="break-words text-[#26354a]">{value}</dd>
    </div>
  )
}

function SearchFields({
  draft,
  update,
}: {
  draft: Draft
  update: <K extends keyof Draft>(field: K, value: Draft[K]) => void
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-[#dde4ea] bg-[#f8fafb] p-5">
        <p className="text-xs text-[#5d6c7d]">Google preview</p>
        <p className="mt-2 truncate text-xl text-[#1a0dab]">
          {draft.metaTitle || draft.label || 'Page title'}
        </p>
        <p className="mt-1 truncate text-sm text-[#18733b]">
          {draft.canonicalUrl ||
            `https://www.atticagoldcompany.com${draft.path === '*' ? '' : draft.path}`}
        </p>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#4c5663]">
          {draft.description ||
            'Add a useful description that explains this page and encourages qualified visitors to click.'}
        </p>
      </div>
      <Field
        count={`${draft.metaTitle.length}/60`}
        hint="Leave blank to keep the title currently defined in code."
        label="Meta title"
      >
        <Input onChange={(value) => update('metaTitle', value)} value={draft.metaTitle} />
      </Field>
      <Field count={`${draft.description.length}/160`} label="Meta description">
        <Textarea
          onChange={(value) => update('description', value)}
          rows={4}
          value={draft.description}
        />
      </Field>
      <Field
        hint="Comma-separated; stored for editorial targeting and compatible search engines."
        label="Focus keywords"
      >
        <Input onChange={(value) => update('keywords', value)} value={draft.keywords} />
      </Field>
      <Field label="Canonical URL">
        <Input
          onChange={(value) => update('canonicalUrl', value)}
          placeholder="https://www.atticagoldcompany.com/services/"
          value={draft.canonicalUrl}
        />
      </Field>
    </div>
  )
}

function SocialFields({
  draft,
  onImageRemove,
  onImageUpload,
  update,
  uploading,
}: {
  draft: Draft
  onImageRemove: () => void
  onImageUpload: (file: File | null) => void
  update: <K extends keyof Draft>(field: K, value: Draft[K]) => void
  uploading: boolean
}) {
  return (
    <div className="grid gap-7 lg:grid-cols-2">
      <div className="space-y-5">
        <SectionTitle
          title="Open Graph"
          text="Used by Facebook, LinkedIn, WhatsApp and other sharing surfaces."
        />
        <Field label="Open Graph title">
          <Input onChange={(v) => update('openGraphTitle', v)} value={draft.openGraphTitle} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Open Graph locale">
            <Input
              onChange={(v) => update('openGraphLocale', v)}
              placeholder="en_US"
              value={draft.openGraphLocale}
            />
          </Field>
          <Field label="Open Graph type">
            <Input
              onChange={(v) => update('openGraphType', v)}
              placeholder="article"
              value={draft.openGraphType}
            />
          </Field>
        </div>
        <Field label="Open Graph site name">
          <Input
            onChange={(v) => update('openGraphSiteName', v)}
            placeholder="Attica Gold Company"
            value={draft.openGraphSiteName}
          />
        </Field>
        <Field label="Open Graph updated time">
          <Input
            onChange={(v) => update('openGraphUpdatedTime', v)}
            placeholder="2026-05-29T22:00:47+05:30"
            value={draft.openGraphUpdatedTime}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Article published time">
            <Input
              onChange={(v) => update('articlePublishedTime', v)}
              placeholder="2026-02-27T16:41:13+05:30"
              value={draft.articlePublishedTime}
            />
          </Field>
          <Field label="Article modified time">
            <Input
              onChange={(v) => update('articleModifiedTime', v)}
              placeholder="2026-05-29T22:00:47+05:30"
              value={draft.articleModifiedTime}
            />
          </Field>
        </div>
        <Field label="Open Graph description">
          <Textarea
            onChange={(v) => update('openGraphDescription', v)}
            rows={4}
            value={draft.openGraphDescription}
          />
        </Field>
        <Field label="Open Graph image">
          <Input
            onChange={(v) => update('openGraphImage', v)}
            placeholder="/images/social/services.jpg"
            value={draft.openGraphImage}
          />
        </Field>
        <div className="overflow-hidden rounded-xl border border-[#dde4ea] bg-[#f8fafb]">
          {draft.openGraphImage ? (
            <div
              aria-label={draft.openGraphImageAlt || 'Open Graph image preview'}
              className="aspect-[1200/630] bg-[#e9edf1] bg-cover bg-center"
              role="img"
              style={{
                backgroundImage: `url(${JSON.stringify(draft.openGraphImage).slice(1, -1)})`,
              }}
            />
          ) : (
            <div className="flex aspect-[1200/630] items-center justify-center text-[#8995a5]">
              <div className="text-center">
                <ImageIcon className="mx-auto h-9 w-9" />
                <p className="mt-2 text-xs">Recommended size: 1200 × 630</p>
              </div>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2 border-t border-[#dde4ea] bg-white p-3">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#287f71] px-3 py-2 text-xs font-bold text-white hover:bg-[#216b60]">
              {uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <UploadCloud className="h-4 w-4" />
              )}
              {uploading ? 'Uploading…' : draft.openGraphImage ? 'Replace image' : 'Upload image'}
              <input
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploading}
                onChange={(event) => {
                  onImageUpload(event.target.files?.[0] || null)
                  event.target.value = ''
                }}
                type="file"
              />
            </label>
            {draft.openGraphImage ? (
              <button
                className="inline-flex items-center gap-1 px-2 py-2 text-xs font-semibold text-red-700"
                onClick={onImageRemove}
                type="button"
              >
                <X className="h-4 w-4" /> Remove
              </button>
            ) : null}
          </div>
        </div>
        <Field label="Image alternative text">
          <Input
            onChange={(v) => update('openGraphImageAlt', v)}
            placeholder="Describe the image for accessibility"
            value={draft.openGraphImageAlt}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Width">
            <NumberInput
              onChange={(v) => update('openGraphImageWidth', v)}
              placeholder="1200"
              value={draft.openGraphImageWidth}
            />
          </Field>
          <Field label="Height">
            <NumberInput
              onChange={(v) => update('openGraphImageHeight', v)}
              placeholder="630"
              value={draft.openGraphImageHeight}
            />
          </Field>
          <Field label="MIME type">
            <Input
              onChange={(v) => update('openGraphImageType', v)}
              placeholder="image/webp"
              value={draft.openGraphImageType}
            />
          </Field>
        </div>
      </div>
      <div className="space-y-5">
        <SectionTitle title="X / Twitter" text="Blank fields inherit the Open Graph values." />
        <Field label="Twitter title">
          <Input onChange={(v) => update('twitterTitle', v)} value={draft.twitterTitle} />
        </Field>
        <Field label="Twitter description">
          <Textarea
            onChange={(v) => update('twitterDescription', v)}
            rows={4}
            value={draft.twitterDescription}
          />
        </Field>
        <Field label="Twitter image">
          <Input
            onChange={(v) => update('twitterImage', v)}
            placeholder="/images/social/services.jpg"
            value={draft.twitterImage}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Twitter label 1">
            <Input
              onChange={(v) => update('twitterLabel1', v)}
              placeholder="Time to read"
              value={draft.twitterLabel1}
            />
          </Field>
          <Field label="Twitter data 1">
            <Input
              onChange={(v) => update('twitterData1', v)}
              placeholder="22 minutes"
              value={draft.twitterData1}
            />
          </Field>
        </div>
      </div>
    </div>
  )
}

function AdvancedFields({
  draft,
  update,
}: {
  draft: Draft
  update: <K extends keyof Draft>(field: K, value: Draft[K]) => void
}) {
  return (
    <div className="space-y-7">
      <div>
        <SectionTitle
          title="Indexing controls"
          text="These values produce standard robots and Googlebot directives."
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Toggle
            checked={draft.enabled}
            label="Enable this override"
            onChange={(v) => update('enabled', v)}
          />
          <Toggle
            checked={draft.robotsIndex}
            label="Allow indexing"
            onChange={(v) => update('robotsIndex', v)}
          />
          <Toggle
            checked={draft.robotsFollow}
            label="Follow links"
            onChange={(v) => update('robotsFollow', v)}
          />
          <Toggle
            checked={draft.noArchive}
            label="Prevent cached copy"
            onChange={(v) => update('noArchive', v)}
          />
          <Toggle
            checked={draft.noSnippet}
            label="Prevent snippets"
            onChange={(v) => update('noSnippet', v)}
          />
          <Toggle
            checked={draft.noImageIndex}
            label="Prevent image indexing"
            onChange={(v) => update('noImageIndex', v)}
          />
        </div>
      </div>
      <Field
        hint="Optional exact robots content. When filled, this overrides the toggles above and preserves directives such as max-snippet or max-image-preview."
        label="Robots meta content"
      >
        <Input
          onChange={(v) => update('robotsContent', v)}
          placeholder="follow, index, max-snippet:-1, max-video-preview:-1, max-image-preview:large"
          value={draft.robotsContent}
        />
      </Field>
      <Field
        hint='JSON object of additional meta names and values, for example {"google-site-verification":"..."}.'
        label="Custom meta tags"
      >
        <CodeArea onChange={(v) => update('customMeta', v)} rows={8} value={draft.customMeta} />
      </Field>
      <Field
        hint='JSON array for exact meta tags, for example [{"property":"article:published_time","content":"2026-02-27T16:41:13+05:30"}].'
        label="Raw meta tags"
      >
        <CodeArea onChange={(v) => update('customMetaTags', v)} rows={8} value={draft.customMetaTags} />
      </Field>
      <Field
        hint='JSON array for link tags, for example [{"rel":"alternate","href":"https://example.com/"}]. Canonical remains managed by the Canonical URL field.'
        label="Raw link tags"
      >
        <CodeArea onChange={(v) => update('customLinkTags', v)} rows={8} value={draft.customLinkTags} />
      </Field>
    </div>
  )
}

function ScriptFields({
  draft,
  update,
}: {
  draft: Draft
  update: <K extends keyof Draft>(field: K, value: Draft[K]) => void
}) {
  return (
    <div className="space-y-7">
      <Field
        hint="Enter a JSON object or array. Page-specific JSON-LD replaces the Site defaults (*) schema on that page. Leave empty to use the default schema."
        label="Structured data / JSON-LD"
      >
        <CodeArea
          onChange={(v) => update('schemaMarkup', v)}
          placeholder={'{\n  "@context": "https://schema.org",\n  "@type": "Organization"\n}'}
          rows={16}
          value={draft.schemaMarkup}
        />
      </Field>
      <div className="grid gap-6 lg:grid-cols-2">
        <Field
          hint="JavaScript only; loads as soon as the page becomes interactive. Do not include <script> tags."
          label="Page script"
        >
          <CodeArea onChange={(v) => update('headScript', v)} rows={12} value={draft.headScript} />
        </Field>
        <Field
          hint="JavaScript only; loads after the page and browser are idle. Do not include <script> tags."
          label="Deferred script"
        >
          <CodeArea onChange={(v) => update('bodyScript', v)} rows={12} value={draft.bodyScript} />
        </Field>
      </div>
    </div>
  )
}

function SectionTitle({ text, title }: { text: string; title: string }) {
  return (
    <div>
      <h3 className="font-bold text-[#26354a]">{title}</h3>
      <p className="mt-1 text-xs leading-5 text-[#7b899b]">{text}</p>
    </div>
  )
}

function Field({
  children,
  count,
  hint,
  label,
}: {
  children: React.ReactNode
  count?: string
  hint?: string
  label: string
}) {
  return (
    <label className="block">
      <span className="mb-2 flex items-center justify-between gap-3 text-sm font-semibold text-[#40516a]">
        <span>{label}</span>
        {count ? <span className="text-xs font-normal text-[#8a97a7]">{count}</span> : null}
      </span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs leading-5 text-[#8995a5]">{hint}</span> : null}
    </label>
  )
}

function Input({
  disabled,
  onChange,
  placeholder,
  value,
}: {
  disabled?: boolean
  onChange: (value: string) => void
  placeholder?: string
  value: string
}) {
  return (
    <input
      className="h-11 w-full rounded-lg border border-[#d8e0e7] bg-white px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10 disabled:bg-[#f3f5f7]"
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      value={value}
    />
  )
}

function NumberInput({
  onChange,
  placeholder,
  value,
}: {
  onChange: (value: number | null) => void
  placeholder?: string
  value: number | null
}) {
  return (
    <input
      className="h-11 w-full rounded-lg border border-[#d8e0e7] bg-white px-3 text-sm outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10"
      min={1}
      onChange={(event) => {
        const next = Number(event.target.value)
        onChange(event.target.value && Number.isInteger(next) && next > 0 ? next : null)
      }}
      placeholder={placeholder}
      type="number"
      value={value ?? ''}
    />
  )
}

function Textarea({
  onChange,
  rows,
  value,
}: {
  onChange: (value: string) => void
  rows: number
  value: string
}) {
  return (
    <textarea
      className="w-full rounded-lg border border-[#d8e0e7] bg-white px-3 py-2.5 text-sm leading-6 outline-none transition focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/10"
      onChange={(event) => onChange(event.target.value)}
      rows={rows}
      value={value}
    />
  )
}

function CodeArea({
  onChange,
  placeholder,
  rows,
  value,
}: {
  onChange: (value: string) => void
  placeholder?: string
  rows: number
  value: string
}) {
  return (
    <textarea
      className="w-full rounded-lg border border-[#26354a] bg-[#17202d] px-4 py-3 font-mono text-xs leading-6 text-[#dce7ee] outline-none focus:border-[#3ea996] focus:ring-2 focus:ring-[#3ea996]/20"
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      rows={rows}
      spellCheck={false}
      value={value}
    />
  )
}

function Toggle({
  checked,
  label,
  onChange,
}: {
  checked: boolean
  label: string
  onChange: (value: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-[#e0e6eb] px-4 py-3 text-sm text-[#40516a]">
      <span>{label}</span>
      <input
        checked={checked}
        className="h-4 w-4 accent-[#287f71]"
        onChange={(event) => onChange(event.target.checked)}
        type="checkbox"
      />
    </label>
  )
}
