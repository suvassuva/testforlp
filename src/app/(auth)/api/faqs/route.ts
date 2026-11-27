import configPromise from '@payload-config'
import { revalidatePath, revalidateTag } from 'next/cache'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import { getPayload, type Where } from 'payload'

import { ADMIN_SESSION_COOKIE, parseAdminSessionCookie } from '@/lib/adminAuth'
import { FAQ_PAGE_PATH, normalizeTargetPath } from '@/lib/faqSets'

export const dynamic = 'force-dynamic'

function revalidateFAQContent() {
  revalidateTag('faq-sets', { expire: 0 })
  revalidatePath(FAQ_PAGE_PATH)
}

type FAQInput = {
  enabled?: unknown
  faqs?: unknown
  heading?: unknown
  id?: unknown
  kind?: unknown
  name?: unknown
  slug?: unknown
  targetPaths?: unknown
}

function text(value: unknown) {
  return typeof value === 'string' ? value.trim() : ''
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

async function sessionIsValid() {
  const cookieStore = await cookies()
  return Boolean(parseAdminSessionCookie(cookieStore.get(ADMIN_SESSION_COOKIE)?.value))
}

function validateInput(body: FAQInput) {
  const name = text(body.name)
  const heading = text(body.heading)
  const slug = slugify(text(body.slug) || name)
  const kind = body.kind === 'branch-template' ? 'branch-template' : 'standard'
  const enabled = body.enabled !== false
  const rawFaqs = Array.isArray(body.faqs) ? body.faqs : []
  const rawPaths = Array.isArray(body.targetPaths) ? body.targetPaths : []

  if (!name || name.length > 160 || !slug || slug.length > 160) {
    return { error: 'Name and slug are required and must be 160 characters or fewer.' } as const
  }
  if (!heading || heading.length > 300) {
    return { error: 'A heading of 300 characters or fewer is required.' } as const
  }
  if (!rawFaqs.length || rawFaqs.length > 50) {
    return { error: 'Add between 1 and 50 questions.' } as const
  }

  const faqs: { answer: string; question: string }[] = []
  for (const rawFaq of rawFaqs) {
    if (!rawFaq || typeof rawFaq !== 'object' || Array.isArray(rawFaq)) {
      return { error: 'Every FAQ entry must contain a question and answer.' } as const
    }
    const record = rawFaq as Record<string, unknown>
    const question = text(record.question)
    const answer = text(record.answer)
    if (!question || question.length > 500 || !answer || answer.length > 5000) {
      return { error: 'Every FAQ requires a valid question and answer.' } as const
    }
    faqs.push({ answer, question })
  }

  const targetPaths = [
    ...new Set(rawPaths.map((path) => normalizeTargetPath(text(path))).filter(Boolean)),
  ]
  if (targetPaths.length > 100 || targetPaths.some((path) => path.length > 500)) {
    return { error: 'Use no more than 100 valid target paths.' } as const
  }

  return {
    data: {
      enabled,
      faqs,
      heading,
      kind,
      name,
      slug,
      targetPaths: targetPaths.map((path) => ({ path })),
    },
  } as const
}

async function ensureUniqueBranchTemplate(id?: number) {
  const payload = await getPayload({ config: configPromise })
  const where: Where = {
    and: [
      { kind: { equals: 'branch-template' } },
      { enabled: { equals: true } },
      ...(id ? [{ id: { not_equals: id } }] : []),
    ],
  }
  const existing = await payload.find({
    collection: 'faq-sets',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where,
  })
  return existing.docs[0] || null
}

function containsFAQReference(value: unknown, id: number): boolean {
  if (!value || typeof value !== 'object') return false
  if (Array.isArray(value)) return value.some((item) => containsFAQReference(item, id))

  const record = value as Record<string, unknown>
  if (record.blockType === 'faq') {
    const faqSet = record.faqSet
    const reference =
      typeof faqSet === 'object' && faqSet
        ? Number((faqSet as Record<string, unknown>).id)
        : Number(faqSet)
    if (reference === id) return true
  }
  return Object.values(record).some((item) => containsFAQReference(item, id))
}

async function findFAQUsage(id: number) {
  const payload = await getPayload({ config: configPromise })
  const [posts, pages] = await Promise.all([
    payload.find({
      collection: 'posts',
      depth: 0,
      limit: 1000,
      overrideAccess: true,
      pagination: false,
      select: { content: true, title: true },
    }),
    payload.find({
      collection: 'pages',
      depth: 0,
      limit: 1000,
      overrideAccess: true,
      pagination: false,
      select: { layout: true, title: true },
    }),
  ])

  return [
    ...posts.docs
      .filter((post) => containsFAQReference(post.content, id))
      .map((post) => `blog “${post.title}”`),
    ...pages.docs
      .filter((page) => containsFAQReference(page.layout, id))
      .map((page) => `page “${page.title}”`),
  ]
}

export async function GET() {
  if (!(await sessionIsValid())) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'faq-sets',
    depth: 0,
    limit: 500,
    overrideAccess: true,
    pagination: false,
    sort: 'name',
  })
  return NextResponse.json({ faqSets: result.docs })
}

export async function POST(request: Request) {
  if (!(await sessionIsValid())) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as FAQInput
  const validated = validateInput(body)
  if ('error' in validated) {
    return NextResponse.json({ message: validated.error }, { status: 422 })
  }
  if (
    validated.data.kind === 'branch-template' &&
    validated.data.enabled &&
    (await ensureUniqueBranchTemplate())
  ) {
    return NextResponse.json(
      { message: 'Disable the current branch template before enabling another one.' },
      { status: 409 },
    )
  }

  const payload = await getPayload({ config: configPromise })
  const faqSet = await payload.create({
    collection: 'faq-sets',
    data: validated.data,
    overrideAccess: true,
  })
  revalidateFAQContent()
  return NextResponse.json({ faqSet }, { status: 201 })
}

export async function PUT(request: Request) {
  if (!(await sessionIsValid())) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const body = (await request.json()) as FAQInput
  const id = Number(body.id)
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ message: 'A valid FAQ set ID is required.' }, { status: 400 })
  }
  const validated = validateInput(body)
  if ('error' in validated) {
    return NextResponse.json({ message: validated.error }, { status: 422 })
  }
  if (
    validated.data.kind === 'branch-template' &&
    validated.data.enabled &&
    (await ensureUniqueBranchTemplate(id))
  ) {
    return NextResponse.json(
      { message: 'Disable the current branch template before enabling another one.' },
      { status: 409 },
    )
  }

  const payload = await getPayload({ config: configPromise })
  const faqSet = await payload.update({
    collection: 'faq-sets',
    id,
    data: validated.data,
    overrideAccess: true,
  })
  revalidateFAQContent()
  return NextResponse.json({ faqSet })
}

export async function DELETE(request: Request) {
  if (!(await sessionIsValid())) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  const id = Number(new URL(request.url).searchParams.get('id'))
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ message: 'A valid FAQ set ID is required.' }, { status: 400 })
  }

  const payload = await getPayload({ config: configPromise })
  const usage = await findFAQUsage(id)
  if (usage.length) {
    return NextResponse.json(
      { message: `Remove this FAQ set from ${usage.slice(0, 3).join(', ')} before deleting it.` },
      { status: 409 },
    )
  }
  await payload.delete({ collection: 'faq-sets', id, overrideAccess: true })
  revalidateFAQContent()
  return NextResponse.json({ deleted: true })
}
