'use client'

import {
  AlertTriangle,
  Bold,
  Check,
  CircleHelp,
  Copy,
  ExternalLink,
  Heading2,
  Italic,
  Link2,
  List,
  Search,
  Send,
  Strikethrough,
  Underline,
  UploadCloud,
  X,
} from 'lucide-react'
import NextImage from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { showErrorToast, showSuccessToast } from '@/lib/appToast'
import type { BlogSheetPost } from '@/lib/blogSheet'
import type { InternalLinkSuggestion } from '@/lib/blogReview'
import type { FaqSet } from '@/payload-types'

type ReviewPost = BlogSheetPost & {
  cmsPostId: number | string | null
  cmsStatus: 'draft' | 'published' | null
  cmsTitle: string
  websiteLastCheckedAt: string | null
  websiteMatchConfidence: number | null
  websiteMatchMethod: string | null
  websiteStatus: 'ambiguous' | 'draft' | 'error' | 'not_found' | 'published' | 'unchecked'
  wordpressLink: string | null
  wordpressPostId: number | null
  wordpressSlug: string | null
}

type SheetResponse = {
  posts: ReviewPost[]
  sheetGid: number
  sheetTitle: string
  spreadsheetId: string
  spreadsheetTitle: string
  websiteStatusSummary: {
    ambiguous: number
    checked: number
    lastCheckedAt: string | null
    notFound: number
    published: number
  }
}

type ReviewDraft = {
  canonical: string
  content: string
  excerpt: string
  focusKeywords: string
  imageAlt: string
  imageCaption: string
  imageDescription: string
  metaDescription: string
  metaTitle: string
  schemaMarkupNotes: string
  slug: string
  title: string
}

type HeroImageDetails = {
  alt: string
  caption: string
  description: string
  filename: string
  id: number
  url: string
}

type ArticlePayload = Partial<ReviewDraft> & {
  faqSetIds?: number[]
  heroImage?: HeroImageDetails | null
  internalLinks?: InternalLinkSuggestion[]
  message?: string
}

type Notice = { kind: 'error'; text: string } | null

const emptyDraft: ReviewDraft = {
  canonical: '',
  content: '',
  excerpt: '',
  focusKeywords: '',
  imageAlt: '',
  imageCaption: '',
  imageDescription: '',
  metaDescription: '',
  metaTitle: '',
  schemaMarkupNotes: '',
  slug: '',
  title: '',
}

const defaultInternalLinks: InternalLinkSuggestion[] = [
  { context: '', title: 'Attica Gold Company', url: 'https://www.atticagoldcompany.com/' },
  {
    context: '',
    title: 'Sell Gold for Cash',
    url: 'https://www.atticagoldcompany.com/services/sell-gold-for-cash/',
  },
  {
    context: '',
    title: 'Release Pledged Gold',
    url: 'https://www.atticagoldcompany.com/services/release-pledged-gold/',
  },
  { context: '', title: 'Gold Services', url: 'https://www.atticagoldcompany.com/services/' },
  {
    context: '',
    title: 'Sell Gold Price Calculator',
    url: 'https://www.atticagoldcompany.com/services/sell-gold-calculator/',
  },
  {
    context: '',
    title: 'Find an Attica Branch',
    url: 'https://www.atticagoldcompany.com/branches/',
  },
  {
    context: '',
    title: 'About Attica Gold Company',
    url: 'https://www.atticagoldcompany.com/about-us/',
  },
]

const ARTICLE_CONTENT_CLASS =
  'prose prose-slate max-w-none [&_a]:text-[#b71920] [&_a]:underline [&_a]:underline-offset-[0.14em] [&_table]:my-6 [&_table]:w-full [&_table]:border-collapse [&_table]:overflow-hidden [&_table]:rounded-lg [&_table]:border [&_table]:border-[#d7e4e0] [&_table]:text-sm [&_th]:bg-[#287f71] [&_th]:px-4 [&_th]:py-3 [&_th]:text-left [&_th]:font-semibold [&_th]:text-white [&_td]:border-t [&_td]:border-[#e3e8ee] [&_td]:px-4 [&_td]:py-3 [&_td]:text-[#29364d] [&_tr:nth-child(odd)_td]:bg-[#f0f7f5]'

function draftFromPost(post: ReviewPost): ReviewDraft {
  return {
    canonical: post.canonical,
    content: '',
    excerpt: '',
    focusKeywords: [post.keyword, ...post.secondaryKeywords].filter(Boolean).join(', '),
    imageAlt: post.title,
    imageCaption: post.metaDescription,
    imageDescription: post.metaDescription,
    metaDescription: post.metaDescription,
    metaTitle: post.metaTitle,
    schemaMarkupNotes: post.schemas,
    slug: post.slug,
    title: post.title,
  }
}

export function BlogPostsTable() {
  const articleRequests = useRef(new Map<string, Promise<ArticlePayload>>())
  const editorScrollRef = useRef<HTMLDivElement>(null)
  const [data, setData] = useState<SheetResponse | null>(null)
  const [draft, setDraft] = useState<ReviewDraft>(emptyDraft)
  const [selected, setSelected] = useState<ReviewPost | null>(null)
  const [loading, setLoading] = useState(true)
  const [contentLoading, setContentLoading] = useState(false)
  const [featuredImage, setFeaturedImage] = useState<File | null>(null)
  const [featuredImagePreview, setFeaturedImagePreview] = useState('')
  const [heroImage, setHeroImage] = useState<HeroImageDetails | null>(null)
  const [internalLinks, setInternalLinks] = useState<InternalLinkSuggestion[]>([])
  const [availableFAQSets, setAvailableFAQSets] = useState<FaqSet[]>([])
  const [faqSetIds, setFAQSetIds] = useState<number[]>([])
  const [customLinks, setCustomLinks] = useState<InternalLinkSuggestion[]>([])
  const [addLinkOpen, setAddLinkOpen] = useState(false)
  const [newLinkTitle, setNewLinkTitle] = useState('')
  const [newLinkUrl, setNewLinkUrl] = useState('')
  const [savingLink, setSavingLink] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)
  const [editorError, setEditorError] = useState('')
  const [query, setQuery] = useState('')
  const [previewOpen, setPreviewOpen] = useState(false)
  const [copiedUrl, setCopiedUrl] = useState('')
  const [publishingStatus, setPublishingStatus] = useState<'draft' | 'published' | null>(null)
  const [sidebarTab, setSidebarTab] = useState<'blocks' | 'links' | 'settings'>('settings')

  const loadPosts = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true)
    setNotice(null)

    try {
      const response = await fetch('/api/blog-posts', { cache: 'no-store' })
      const payload = (await response.json().catch(() => null)) as
        (SheetResponse & { message?: string }) | null

      if (!response.ok || !payload) {
        throw new Error(payload?.message || 'Could not load the agency blog sheet.')
      }

      setData(payload)
    } catch (error) {
      setNotice({
        kind: 'error',
        text: error instanceof Error ? error.message : 'Could not load the agency blog sheet.',
      })
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadPosts()
  }, [loadPosts])

  useEffect(() => {
    if (!featuredImage) {
      setFeaturedImagePreview('')
      return
    }

    const url = URL.createObjectURL(featuredImage)
    setFeaturedImagePreview(url)
    return () => URL.revokeObjectURL(url)
  }, [featuredImage])

  const filteredPosts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return (data?.posts || [])
      .filter((post) => {
        if (!normalizedQuery) return true

        return [post.blogNumber.toString(), post.title, post.slug, post.keyword].some((value) =>
          value.toLowerCase().includes(normalizedQuery),
        )
      })
      .sort(
        (first, second) =>
          first.blogNumber - second.blogNumber || first.primaryRow - second.primaryRow,
      )
  }, [data?.posts, query])

  useEffect(() => {
    void fetch('/api/blog-posts/links', { cache: 'no-store' })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          links?: InternalLinkSuggestion[]
        } | null
        if (response.ok && payload?.links) setCustomLinks(payload.links)
      })
      .catch(() => undefined)
  }, [])

  useEffect(() => {
    void fetch('/api/faqs', { cache: 'no-store' })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          faqSets?: FaqSet[]
        } | null
        if (response.ok && payload?.faqSets) {
          setAvailableFAQSets(
            payload.faqSets.filter((set) => set.enabled && set.kind === 'standard'),
          )
        }
      })
      .catch(() => undefined)
  }, [])

  async function saveCustomLink() {
    const title = newLinkTitle.trim()
    const url = newLinkUrl.trim()
    if (!title || !url) return

    setSavingLink(true)
    try {
      const response = await fetch('/api/blog-posts/links', {
        body: JSON.stringify({ title, url }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const payload = (await response.json().catch(() => null)) as {
        links?: InternalLinkSuggestion[]
        message?: string
      } | null

      if (!response.ok || !payload?.links) {
        throw new Error(payload?.message || 'Could not save the link.')
      }

      setCustomLinks(payload.links)
      setNewLinkTitle('')
      setNewLinkUrl('')
      setAddLinkOpen(false)
    } catch (error) {
      showErrorToast({
        description: error instanceof Error ? error.message : 'Could not save the link.',
      })
    } finally {
      setSavingLink(false)
    }
  }

  async function deleteCustomLink(url: string) {
    try {
      const response = await fetch(`/api/blog-posts/links?url=${encodeURIComponent(url)}`, {
        method: 'DELETE',
      })
      const payload = (await response.json().catch(() => null)) as {
        links?: InternalLinkSuggestion[]
        message?: string
      } | null

      if (!response.ok || !payload?.links) {
        throw new Error(payload?.message || 'Could not remove the link.')
      }

      setCustomLinks(payload.links)
    } catch (error) {
      showErrorToast({
        description: error instanceof Error ? error.message : 'Could not remove the link.',
      })
    }
  }

  async function copyLink(url: string) {
    try {
      await navigator.clipboard.writeText(url)
      setCopiedUrl(url)
      setTimeout(() => setCopiedUrl((current) => (current === url ? '' : current)), 2000)
    } catch {
      showErrorToast({ description: 'Could not copy the link to the clipboard.' })
    }
  }

  function requestArticle(post: ReviewPost) {
    const cached = articleRequests.current.get(post.id)
    if (cached) return cached

    const request = fetch(`/api/blog-posts/content?sourceId=${encodeURIComponent(post.id)}`, {
      cache: 'no-store',
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as ArticlePayload | null
        if (!response.ok || !payload?.content) {
          throw new Error(payload?.message || 'Could not load the linked agency article.')
        }
        return payload
      })
      .catch((error) => {
        articleRequests.current.delete(post.id)
        throw error
      })

    articleRequests.current.set(post.id, request)
    return request
  }

  function prefetchArticle(post: ReviewPost) {
    void requestArticle(post).catch(() => undefined)
  }

  // Warm the article cache for the first posts in the list so opening one is
  // instant; requestArticle dedupes, so hover-prefetch and clicks reuse this.
  useEffect(() => {
    for (const post of filteredPosts.slice(0, 6)) {
      prefetchArticle(post)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPosts])

  async function loadArticle(post: ReviewPost) {
    setContentLoading(true)
    setEditorError('')

    try {
      const payload = await requestArticle(post)

      setDraft((current) => ({
        ...(() => {
          const title = payload.title ?? current.title
          const excerpt = payload.excerpt ?? current.excerpt
          const metaDescription = payload.metaDescription ?? current.metaDescription
          const autoAlt = !current.imageAlt || current.imageAlt === current.title
          const autoCaption =
            !current.imageCaption ||
            current.imageCaption === current.metaDescription ||
            current.imageCaption === current.excerpt
          const autoDescription =
            !current.imageDescription ||
            current.imageDescription === current.excerpt ||
            current.imageDescription === current.metaDescription

          return {
            ...current,
            canonical: payload.canonical ?? current.canonical,
            content: payload.content || '',
            excerpt,
            focusKeywords: payload.focusKeywords ?? current.focusKeywords,
            imageAlt: payload.heroImage?.alt || (autoAlt ? title : current.imageAlt),
            imageCaption:
              payload.heroImage?.caption ||
              (autoCaption ? metaDescription || excerpt : current.imageCaption),
            imageDescription:
              payload.heroImage?.description ||
              (autoDescription ? excerpt || metaDescription : current.imageDescription),
            metaDescription,
            metaTitle: payload.metaTitle ?? current.metaTitle,
            schemaMarkupNotes: payload.schemaMarkupNotes ?? current.schemaMarkupNotes,
            slug: payload.slug ?? current.slug,
            title,
          }
        })(),
      }))
      setHeroImage(payload.heroImage || null)
      setFAQSetIds(payload.faqSetIds || [])
      setInternalLinks(payload.internalLinks || [])
    } catch (error) {
      setEditorError(
        error instanceof Error ? error.message : 'Could not load the linked agency article.',
      )
    } finally {
      setContentLoading(false)
    }
  }

  function openPost(post: ReviewPost) {
    setSelected(post)
    setDraft(draftFromPost(post))
    setFeaturedImage(null)
    setHeroImage(null)
    setFAQSetIds([])
    setInternalLinks([])
    setEditorError('')
    setNotice(null)
    setSidebarTab('settings')
    void loadArticle(post)
  }

  function updateDraft(field: keyof ReviewDraft, value: string) {
    setDraft((current) => {
      const next = { ...current, [field]: value }
      if (field === 'title' && (!current.imageAlt || current.imageAlt === current.title)) {
        next.imageAlt = value
      }
      if (
        field === 'metaDescription' &&
        (!current.imageCaption ||
          current.imageCaption === current.metaDescription ||
          current.imageCaption === current.excerpt)
      ) {
        next.imageCaption = value || current.excerpt
      }
      if (
        field === 'excerpt' &&
        (!current.imageDescription ||
          current.imageDescription === current.excerpt ||
          current.imageDescription === current.metaDescription)
      ) {
        next.imageDescription = value || current.metaDescription
      }
      return next
    })
  }

  function chooseFeaturedImage(file: File | null) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setEditorError('The featured image must be a JPG, PNG, or WebP file.')
      return
    }
    if (file.size > 10 * 1024 * 1024) {
      setEditorError('The featured image must be 10 MB or smaller.')
      return
    }

    setFeaturedImage(file)
    setEditorError('')
  }

  async function createPayloadPost(status: 'draft' | 'published') {
    if (!selected || !draft.content) return null

    setPublishingStatus(status)
    setEditorError('')

    try {
      let selectedHeroImage = heroImage
      if (featuredImage) {
        const mediaForm = new FormData()
        mediaForm.append('file', featuredImage)
        mediaForm.append('alt', draft.imageAlt.trim() || draft.title.trim())
        mediaForm.append(
          'caption',
          draft.imageCaption.trim() || draft.metaDescription.trim() || draft.excerpt.trim(),
        )
        mediaForm.append(
          'description',
          draft.imageDescription.trim() || draft.excerpt.trim() || draft.metaDescription.trim(),
        )
        mediaForm.append('title', draft.title.trim())
        const mediaResponse = await fetch('/api/blog-posts/media', {
          body: mediaForm,
          method: 'POST',
        })
        const mediaPayload = (await mediaResponse.json().catch(() => null)) as {
          media?: HeroImageDetails
          message?: string
        } | null

        if (!mediaResponse.ok || !mediaPayload?.media) {
          throw new Error(mediaPayload?.message || 'Could not upload the featured image.')
        }

        selectedHeroImage = mediaPayload.media
        setHeroImage(mediaPayload.media)
        setFeaturedImage(null)
      }

      const response = await fetch('/api/blog-posts', {
        body: JSON.stringify({
          ...draft,
          faqSetIds,
          heroImageId: selectedHeroImage?.id || null,
          sourceId: selected.id,
          status,
        }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST',
      })
      const payload = (await response.json().catch(() => null)) as {
        existingPost?: {
          id: number | string
          slug: string
          status: 'draft' | 'published'
          title: string
        }
        message?: string
        post?: { id: number | string; slug?: string; status?: 'draft' | 'published' }
      } | null

      if (response.status === 409 && payload?.existingPost) {
        const existing = payload.existingPost
        showSuccessToast({
          description: `A different post (“${existing.title}”) already uses this slug. Change the slug, or edit that post instead.`,
          linkLabel: 'Visit post',
          linkUrl: `${window.location.origin}/${existing.slug}/`,
          title: 'Slug already in use',
        })
        return null
      }

      if (!response.ok || !payload?.post) {
        throw new Error(payload?.message || 'Could not create the Payload post.')
      }

      const postId = payload.post.id

      setData((current) =>
        current
          ? {
              ...current,
              posts: current.posts.map((post) =>
                post.id === selected.id
                  ? {
                      ...post,
                      cmsPostId: payload.post?.id || null,
                      cmsStatus: payload.post?.status || status,
                      cmsTitle: draft.title,
                    }
                  : post,
              ),
            }
          : current,
      )
      setSelected((current) =>
        current
          ? {
              ...current,
              cmsPostId: payload.post?.id || null,
              cmsStatus: payload.post?.status || status,
              cmsTitle: draft.title,
            }
          : current,
      )
      articleRequests.current.delete(selected.id)

      if (status === 'published') {
        const postSlug = payload.post?.slug || draft.slug
        const liveURL = postSlug ? `${window.location.origin}/${postSlug}/` : ''
        showSuccessToast({
          description: payload.message || 'Blog published.',
          linkLabel: 'Go to post',
          linkUrl: liveURL,
          title: 'Success',
        })
      }

      return postId
    } catch (error) {
      setEditorError(error instanceof Error ? error.message : 'Could not create the Payload post.')
      return null
    } finally {
      setPublishingStatus(null)
    }
  }

  const featuredPreviewUrl = useMemo(
    () => (featuredImage ? URL.createObjectURL(featuredImage) : null),
    [featuredImage],
  )
  useEffect(
    () => () => {
      if (featuredPreviewUrl) URL.revokeObjectURL(featuredPreviewUrl)
    },
    [featuredPreviewUrl],
  )
  const previewImageUrl = featuredPreviewUrl || heroImage?.url || ''

  const canSubmit = Boolean(
    selected &&
    draft.title.trim() &&
    draft.slug.trim() &&
    draft.content.trim() &&
    !contentLoading &&
    !publishingStatus,
  )
  const hasFeaturedImage = Boolean(featuredImage || heroImage)

  return (
    <div className="flex h-[calc(100vh-140px)] min-h-[560px] gap-4">
      <aside className="flex w-72 shrink-0 flex-col overflow-hidden rounded border border-[#e3e8ee] bg-white">
        <div className="border-b border-[#e3e8ee] p-3">
          <label className="flex h-10 items-center gap-2 rounded border border-[#cfd8e3] px-3 text-sm text-[#667085]">
            <Search className="h-4 w-4 shrink-0" />
            <input
              className="w-full bg-transparent outline-none"
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search number or title"
              value={query}
            />
          </label>
        </div>

        {notice ? (
          <div className="flex items-start gap-2 border-b border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{notice.text}</span>
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto">
          {loading && !data ? (
            <div className="space-y-1 p-3">
              {Array.from({ length: 10 }, (_, index) => (
                <div className="h-9 animate-pulse rounded bg-[#edf1f4]" key={index} />
              ))}
            </div>
          ) : filteredPosts.length ? (
            filteredPosts.map((post) => (
              <button
                className={`flex w-full items-center gap-2 border-b border-[#f1f3f6] px-3 py-2.5 text-left text-sm ${
                  selected?.id === post.id
                    ? 'bg-[#e6f1ef] font-semibold text-[#287f71]'
                    : post.cmsStatus === 'published'
                      ? 'bg-[#f4fbf7] text-[#29364d] hover:bg-[#eef9f3]'
                      : 'text-[#29364d] hover:bg-[#f7faf9]'
                }`}
                key={post.id}
                onClick={() => openPost(post)}
                onFocus={() => prefetchArticle(post)}
                onMouseEnter={() => prefetchArticle(post)}
                type="button"
              >
                <span className="w-9 shrink-0 text-xs text-[#8a96a6]">{post.blogNumber}</span>
                <span className="min-w-0 flex-1 truncate">
                  {post.title || `Untitled ${post.markerType.toLowerCase()} ${post.blogNumber}`}
                </span>
                {post.wordpressLink || post.contentLink ? (
                  <a
                    className="shrink-0 text-[#8a96a6] hover:text-[#287f71]"
                    href={post.wordpressLink || post.contentLink}
                    onClick={(event) => event.stopPropagation()}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                ) : null}
              </button>
            ))
          ) : (
            <p className="px-3 py-6 text-center text-sm text-[#8a96a6]">
              {data ? 'No posts match your search.' : 'No agency blog posts loaded.'}
            </p>
          )}
        </div>
      </aside>

      {selected ? (
        <>
          <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded border border-[#e3e8ee] bg-white">
            <EditorToolbar />
            <div className="relative flex-1 overflow-y-auto p-6" ref={editorScrollRef}>
              {contentLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 10 }, (_, index) => (
                    <div
                      className="h-4 animate-pulse rounded bg-[#edf1f4]"
                      key={index}
                      style={{ width: `${95 - (index % 3) * 12}%` }}
                    />
                  ))}
                </div>
              ) : draft.content ? (
                <>
                  <ArticleEditor
                    html={draft.content}
                    onChange={(value) => updateDraft('content', value)}
                  />
                  <LinkBubble containerRef={editorScrollRef} />
                </>
              ) : (
                <div className="rounded border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                  No article body is available from the linked agency document.
                </div>
              )}
            </div>
          </section>

          <aside className="flex w-96 shrink-0 flex-col overflow-hidden rounded border border-[#e3e8ee] bg-white">
            <div className="grid grid-cols-3 border-b border-[#e3e8ee] p-2">
              <button
                className={`rounded px-3 py-2 text-sm font-semibold ${sidebarTab === 'settings' ? 'bg-[#e8f3f0] text-[#287f71]' : 'text-[#607087]'}`}
                onClick={() => setSidebarTab('settings')}
                type="button"
              >
                Post settings
              </button>
              <button
                className={`rounded px-3 py-2 text-sm font-semibold ${sidebarTab === 'blocks' ? 'bg-[#e8f3f0] text-[#287f71]' : 'text-[#607087]'}`}
                onClick={() => setSidebarTab('blocks')}
                type="button"
              >
                Blocks
              </button>
              <button
                className={`rounded px-3 py-2 text-sm font-semibold ${sidebarTab === 'links' ? 'bg-[#e8f3f0] text-[#287f71]' : 'text-[#607087]'}`}
                onClick={() => setSidebarTab('links')}
                type="button"
              >
                Internal links
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {sidebarTab === 'settings' ? (
                <div className="flex flex-col gap-4 p-4">
                  <TextField
                    field="title"
                    label="Title"
                    onChange={updateDraft}
                    value={draft.title}
                  />
                  <TextField field="slug" label="Slug" onChange={updateDraft} value={draft.slug} />
                  <TextAreaField
                    field="excerpt"
                    label="Excerpt"
                    onChange={updateDraft}
                    rows={3}
                    value={draft.excerpt}
                  />
                  <TextAreaField
                    field="metaDescription"
                    label="Meta description"
                    onChange={updateDraft}
                    rows={4}
                    value={draft.metaDescription}
                  />
                  <TextField
                    field="metaTitle"
                    label="Meta title"
                    onChange={updateDraft}
                    value={draft.metaTitle}
                  />
                  <TextField
                    field="canonical"
                    label="Canonical"
                    onChange={updateDraft}
                    value={draft.canonical}
                  />
                  <TextAreaField
                    field="focusKeywords"
                    label="Focus keywords"
                    onChange={updateDraft}
                    rows={2}
                    value={draft.focusKeywords}
                  />
                  <TextAreaField
                    field="schemaMarkupNotes"
                    label="Schema markup notes"
                    onChange={updateDraft}
                    rows={3}
                    value={draft.schemaMarkupNotes}
                  />

                  <section className="space-y-3 rounded bg-[#f0f7f5] p-4">
                    <div>
                      <strong className="text-sm text-[#40516a]">Featured image</strong>
                      <p className="mt-1 text-xs leading-5 text-[#748195]">
                        JPG, PNG, or WebP. Maximum 10 MB. A 1200 × 630 image works best for sharing.
                      </p>
                    </div>

                    {featuredImagePreview || heroImage?.url ? (
                      <div className="relative aspect-[1200/630] overflow-hidden rounded border border-[#e0e6ec] bg-[#f4f7f9]">
                        <NextImage
                          alt={draft.imageAlt || 'Featured image preview'}
                          className="object-cover"
                          fill
                          sizes="380px"
                          src={featuredImagePreview || heroImage?.url || ''}
                          unoptimized
                        />
                      </div>
                    ) : null}

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[#287f71] px-3 py-2 text-xs font-semibold text-[#287f71] hover:bg-[#edf7f4]">
                        <UploadCloud className="h-4 w-4" />
                        {featuredImage || heroImage ? 'Replace image' : 'Upload image'}
                        <input
                          accept="image/jpeg,image/png,image/webp"
                          className="hidden"
                          onChange={(event) => {
                            chooseFeaturedImage(event.target.files?.[0] || null)
                            event.target.value = ''
                          }}
                          type="file"
                        />
                      </label>
                      {featuredImage || heroImage ? (
                        <button
                          className="text-xs font-semibold text-[#a13b43] hover:underline"
                          onClick={() => {
                            setFeaturedImage(null)
                            setHeroImage(null)
                          }}
                          type="button"
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                    <TextField
                      field="imageAlt"
                      label="Image alt text"
                      maxLength={255}
                      onChange={updateDraft}
                      value={draft.imageAlt}
                    />
                    <p className="text-xs leading-5 text-[#748195]">
                      Briefly describe the image. Leave blank to use the post title. Saved with the
                      image, so changes also apply wherever that same image is reused.
                    </p>
                  </section>

                  {editorError ? (
                    <div className="flex gap-2 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{editorError}</span>
                    </div>
                  ) : null}
                </div>
              ) : sidebarTab === 'blocks' ? (
                <div className="space-y-4 p-4">
                  <div className="rounded border border-[#9ed3c6] bg-[#f4faf8] p-3 text-xs leading-5 text-[#40516a]">
                    <strong className="flex items-center gap-2 text-sm text-[#287f71]">
                      <CircleHelp className="h-4 w-4" /> FAQ blocks
                    </strong>
                    <p className="mt-1">
                      Select reusable FAQ sets. They are stored as Payload blocks immediately before
                      the closing blog CTA.
                    </p>
                  </div>
                  {availableFAQSets.length ? (
                    availableFAQSets.map((set) => {
                      const checked = faqSetIds.includes(set.id)
                      return (
                        <label
                          className={`flex cursor-pointer gap-3 rounded border p-3 ${checked ? 'border-[#9ed3c6] bg-[#f4faf8]' : 'border-[#dfe5eb]'}`}
                          key={set.id}
                        >
                          <input
                            checked={checked}
                            onChange={(event) =>
                              setFAQSetIds((current) =>
                                event.target.checked
                                  ? [...current, set.id]
                                  : current.filter((id) => id !== set.id),
                              )
                            }
                            type="checkbox"
                          />
                          <span>
                            <strong className="block text-sm text-[#40516a]">{set.name}</strong>
                            <span className="mt-1 block text-xs text-[#748195]">
                              {set.faqs.length} question{set.faqs.length === 1 ? '' : 's'} ·{' '}
                              {set.heading}
                            </span>
                          </span>
                        </label>
                      )
                    })
                  ) : (
                    <p className="rounded border border-dashed border-[#cfd8e3] p-4 text-center text-sm text-[#748195]">
                      Create and enable a reusable set in the FAQ Library first.
                    </p>
                  )}
                  <Link
                    className="block text-center text-sm font-semibold text-[#287f71] hover:underline"
                    href="/faqs/index"
                  >
                    Open FAQ Library
                  </Link>
                </div>
              ) : (
                <div className="space-y-3 p-4">
                  {addLinkOpen ? (
                    <div className="space-y-2 rounded border border-[#9ed3c6] bg-[#f4faf8] p-3">
                      <input
                        autoFocus
                        className="h-9 w-full rounded border border-[#cfd8e3] bg-white px-2 text-sm outline-none focus:border-[#287f71]"
                        onChange={(event) => setNewLinkTitle(event.target.value)}
                        placeholder="Link title"
                        value={newLinkTitle}
                      />
                      <input
                        className="h-9 w-full rounded border border-[#cfd8e3] bg-white px-2 text-sm outline-none focus:border-[#287f71]"
                        onChange={(event) => setNewLinkUrl(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') void saveCustomLink()
                        }}
                        placeholder="https://… or /page-path/"
                        value={newLinkUrl}
                      />
                      <div className="flex gap-2">
                        <button
                          className="rounded bg-[#287f71] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          disabled={savingLink || !newLinkTitle.trim() || !newLinkUrl.trim()}
                          onClick={() => void saveCustomLink()}
                          type="button"
                        >
                          {savingLink ? 'Saving…' : 'Save link'}
                        </button>
                        <button
                          className="rounded border border-[#cfd8e3] px-3 py-1.5 text-xs font-semibold text-[#607087]"
                          onClick={() => setAddLinkOpen(false)}
                          type="button"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      className="w-full rounded border border-dashed border-[#9ed3c6] px-3 py-2 text-sm font-semibold text-[#287f71] hover:bg-[#f4faf8]"
                      onClick={() => setAddLinkOpen(true)}
                      type="button"
                    >
                      + Add link
                    </button>
                  )}
                  {[...internalLinks, ...customLinks, ...defaultInternalLinks]
                    .filter(
                      (link, index, values) =>
                        values.findIndex((item) => item.url === link.url) === index,
                    )
                    .map((link) => (
                      <article
                        className="rounded border border-[#dfe5eb] bg-white p-3"
                        key={link.url}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <strong className="block text-sm text-[#40516a]">{link.title}</strong>
                          <button
                            aria-label={`Copy link to ${link.title}`}
                            className={`inline-flex h-7 shrink-0 items-center gap-1 rounded border px-2 text-xs font-semibold transition ${
                              copiedUrl === link.url
                                ? 'border-[#9ed3c6] bg-[#e8f3f0] text-[#287f71]'
                                : 'border-[#cfd8e3] text-[#607087] hover:bg-[#f7f9fb]'
                            }`}
                            onClick={() => void copyLink(link.url)}
                            title="Copy link"
                            type="button"
                          >
                            {copiedUrl === link.url ? (
                              <>
                                <Check className="h-3 w-3" /> Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" /> Copy
                              </>
                            )}
                          </button>
                          {customLinks.some((item) => item.url === link.url) ? (
                            <button
                              aria-label={`Remove saved link ${link.title}`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-[#e5b7ba] text-[#b71920] hover:bg-[#fdf3f3]"
                              onClick={() => void deleteCustomLink(link.url)}
                              title="Remove saved link"
                              type="button"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                        <a
                          className="mt-1 block break-all text-xs text-[#287f71] hover:underline"
                          href={link.url}
                          rel="noreferrer"
                          target="_blank"
                        >
                          {link.url}
                        </a>
                      </article>
                    ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 border-t border-[#e3e8ee] p-4">
              <button
                className="rounded border border-[#cfd8e3] px-4 py-2 text-sm font-semibold text-[#40516a] disabled:opacity-50"
                disabled={!canSubmit}
                onClick={() => setPreviewOpen(true)}
                type="button"
              >
                Preview blog
              </button>
              <button
                className="inline-flex items-center justify-center gap-2 rounded bg-[#287f71] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                disabled={!canSubmit || !hasFeaturedImage}
                onClick={() => void createPayloadPost('published')}
                title={!hasFeaturedImage ? 'Upload a featured image before posting.' : undefined}
                type="button"
              >
                <Send className="h-4 w-4" />
                {publishingStatus === 'published'
                  ? 'Posting…'
                  : selected.cmsStatus === 'published'
                    ? 'Update website post'
                    : 'Post'}
              </button>
            </div>
          </aside>
        </>
      ) : (
        <section className="flex flex-1 items-center justify-center rounded border border-[#e3e8ee] bg-white text-sm text-[#8a96a6]">
          Select a post from the list to review and publish it.
        </section>
      )}

      {previewOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 md:p-8"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-4xl flex-col overflow-hidden rounded-lg bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#e3e8ee] px-4 py-2">
              <span className="text-sm font-semibold text-[#29364d]">Blog preview</span>
              <button
                aria-label="Close preview"
                className="inline-flex h-8 w-8 items-center justify-center rounded text-[#40516a] hover:bg-[#f0f3f6]"
                onClick={() => setPreviewOpen(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              <div className="mx-auto max-w-3xl px-6 py-10">
                <h1 className="text-3xl font-bold leading-tight text-[#29364d]">{draft.title}</h1>
                {previewImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- local object URL preview
                  <img
                    alt={draft.imageAlt || draft.title}
                    className="mt-6 w-full rounded-lg"
                    src={previewImageUrl}
                  />
                ) : null}
                <div
                  className={`mt-8 ${ARTICLE_CONTENT_CLASS}`}
                  dangerouslySetInnerHTML={{ __html: draft.content }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function EditorToolbar() {
  function command(name: string, value?: string) {
    document.execCommand(name, false, value)
  }

  return (
    <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 border-b border-[#dfe5eb] bg-[#f7f9fb] p-2">
      <ToolbarButton label="Heading 2" onClick={() => command('formatBlock', 'h2')}>
        <Heading2 className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton label="Bold" onClick={() => command('bold')}>
        <Bold className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton label="Italic" onClick={() => command('italic')}>
        <Italic className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton label="Underline" onClick={() => command('underline')}>
        <Underline className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton label="Strikethrough" onClick={() => command('strikeThrough')}>
        <Strikethrough className="h-4 w-4" />
      </ToolbarButton>
      <ToolbarButton label="Bullet list" onClick={() => command('insertUnorderedList')}>
        <List className="h-4 w-4" />
      </ToolbarButton>

      <div className="mx-2 h-6 w-px bg-[#dfe5eb]" />
      <span className="text-xs text-[#8a96a6]">
        Select text in the article to add or edit a link.
      </span>
    </div>
  )
}

// Floating link editor that appears directly above the selected text (or a
// link the caret sits in): paste the copied internal link, Apply, or Remove.
function LinkBubble({ containerRef }: { containerRef: React.RefObject<HTMLDivElement | null> }) {
  const [linkValue, setLinkValue] = useState('')
  const [anchorHref, setAnchorHref] = useState('')
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const savedRange = useRef<Range | null>(null)
  const bubbleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onSelectionChange() {
      // Keep the bubble open while the user is typing/pasting inside it.
      if (bubbleRef.current?.contains(document.activeElement)) return

      const selection = document.getSelection()
      if (!selection || selection.rangeCount === 0) {
        setPosition(null)
        return
      }

      const range = selection.getRangeAt(0)
      const node = range.commonAncestorContainer
      const element = node instanceof Element ? node : node.parentElement
      if (!element?.closest('[data-article-editor]')) {
        setPosition(null)
        return
      }

      const anchor = element.closest('a')
      if (range.collapsed && !anchor) {
        setPosition(null)
        return
      }

      const container = containerRef.current
      if (!container) return

      savedRange.current = range.cloneRange()
      setAnchorHref(anchor?.getAttribute('href') || '')
      setLinkValue(anchor?.getAttribute('href') || '')

      const rect = (anchor && range.collapsed ? anchor : range).getBoundingClientRect()
      const containerRect = container.getBoundingClientRect()
      setPosition({
        left: Math.min(
          Math.max(rect.left - containerRect.left + rect.width / 2, 170),
          container.clientWidth - 170,
        ),
        top: rect.top - containerRect.top + container.scrollTop - 10,
      })
    }

    document.addEventListener('selectionchange', onSelectionChange)
    return () => document.removeEventListener('selectionchange', onSelectionChange)
  }, [containerRef])

  function restoreSelection() {
    const range = savedRange.current
    const selection = document.getSelection()
    if (!range || !selection) return null

    selection.removeAllRanges()
    selection.addRange(range)
    return range
  }

  function selectAnchorContents(anchor: HTMLAnchorElement) {
    const selection = document.getSelection()
    const range = document.createRange()
    range.selectNodeContents(anchor)
    selection?.removeAllRanges()
    selection?.addRange(range)
  }

  function anchorAround(range: Range) {
    const node = range.commonAncestorContainer
    const element = node instanceof Element ? node : node.parentElement
    return element?.closest('a') || null
  }

  function close() {
    setPosition(null)
    setLinkValue('')
    setAnchorHref('')
  }

  function applyLink() {
    const url = linkValue.trim()
    if (!url) return

    const range = restoreSelection()
    if (!range) {
      showErrorToast({ description: 'Select text in the article first, then apply the link.' })
      return
    }

    if (range.collapsed) {
      const anchor = anchorAround(range)
      if (!anchor) {
        showErrorToast({ description: 'Select the text you want to link first.' })
        return
      }
      selectAnchorContents(anchor)
    }

    document.execCommand('createLink', false, url)
    close()
  }

  function removeLink() {
    const range = restoreSelection()
    if (!range) return

    if (range.collapsed) {
      const anchor = anchorAround(range)
      if (!anchor) return
      selectAnchorContents(anchor)
    }

    document.execCommand('unlink', false)
    close()
  }

  if (!position) return null

  return (
    <div
      className="absolute z-20 w-[340px] -translate-x-1/2 -translate-y-full rounded-lg border border-[#dfe5eb] bg-white p-2 shadow-xl"
      ref={bubbleRef}
      style={{ left: position.left, top: position.top }}
    >
      <div className="flex items-center gap-1.5">
        <input
          className="h-8 min-w-0 flex-1 rounded border border-[#cfd8e3] bg-white px-2 text-xs outline-none focus:border-[#287f71]"
          onChange={(event) => setLinkValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              applyLink()
            }
            if (event.key === 'Escape') close()
          }}
          placeholder="Paste the copied link…"
          value={linkValue}
        />
        <button
          className="rounded bg-[#287f71] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
          disabled={!linkValue.trim()}
          onClick={applyLink}
          onMouseDown={(event) => event.preventDefault()}
          type="button"
        >
          Apply
        </button>
        {anchorHref ? (
          <button
            className="rounded border border-[#e5b7ba] px-2.5 py-1.5 text-xs font-semibold text-[#b71920]"
            onClick={removeLink}
            onMouseDown={(event) => event.preventDefault()}
            type="button"
          >
            Remove
          </button>
        ) : null}
      </div>
      {anchorHref ? (
        <p className="mt-1.5 flex items-center gap-1 truncate text-[11px] text-[#8a96a6]">
          <Link2 className="h-3 w-3 shrink-0" /> {anchorHref}
        </p>
      ) : null}
    </div>
  )
}

function ArticleEditor({ html, onChange }: { html: string; onChange: (value: string) => void }) {
  const editorRef = useRef<HTMLDivElement>(null)
  const lastEmitted = useRef('')

  useEffect(() => {
    if (!editorRef.current || html === lastEmitted.current) return
    editorRef.current.innerHTML = html
  }, [html])

  return (
    <div
      className={`${ARTICLE_CONTENT_CLASS} outline-none`}
      contentEditable
      data-article-editor
      onInput={(event) => {
        const value = event.currentTarget.innerHTML
        lastEmitted.current = value
        onChange(value)
      }}
      ref={editorRef}
      suppressContentEditableWarning
    />
  )
}

function ToolbarButton({
  children,
  label,
  onClick,
}: {
  children: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      aria-label={label}
      className="inline-flex h-8 w-8 items-center justify-center rounded border border-transparent text-[#40516a] hover:border-[#cfd8e3] hover:bg-white"
      onClick={onClick}
      onMouseDown={(event) => event.preventDefault()}
      title={label}
      type="button"
    >
      {children}
    </button>
  )
}

function TextField({
  field,
  label,
  maxLength,
  onChange,
  value,
}: {
  field: keyof ReviewDraft
  label: string
  maxLength?: number
  onChange: (field: keyof ReviewDraft, value: string) => void
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
      {label}
      <input
        className="h-10 rounded border border-[#cfd8e3] px-3 font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        maxLength={maxLength}
        onChange={(event) => onChange(field, event.target.value)}
        value={value}
      />
    </label>
  )
}

function TextAreaField({
  field,
  label,
  onChange,
  rows,
  value,
}: {
  field: keyof ReviewDraft
  label: string
  onChange: (field: keyof ReviewDraft, value: string) => void
  rows: number
  value: string
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-semibold text-[#40516a]">
      {label}
      <textarea
        className="rounded border border-[#cfd8e3] px-3 py-2 font-normal outline-none focus:border-[#287f71] focus:ring-2 focus:ring-[#287f71]/15"
        onChange={(event) => onChange(field, event.target.value)}
        rows={rows}
        value={value}
      />
    </label>
  )
}
