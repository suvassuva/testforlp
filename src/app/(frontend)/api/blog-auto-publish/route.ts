import { timingSafeEqual } from 'node:crypto'

import { NextResponse } from 'next/server'

import { runBlogAutoPublish } from '@/lib/blogAutoPublish'
import { createBlogTitleCardMedia } from '@/lib/blogTitleCard'

export const dynamic = 'force-dynamic'
export const maxDuration = 600

// Called once a day by the server's own cron job (curl to 127.0.0.1), with
// "Authorization: Bearer <BLOG_AUTO_PUBLISH_SECRET>". Add ?dryRun=1 to see
// what would be published without changing anything.
function authorized(request: Request) {
  const secret = process.env.BLOG_AUTO_PUBLISH_SECRET?.trim()
  if (!secret || secret.length < 32) return false

  const header = request.headers.get('authorization') || ''
  const expected = Buffer.from(`Bearer ${secret}`)
  const received = Buffer.from(header)

  return expected.length === received.length && timingSafeEqual(expected, received)
}

export async function POST(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ message: 'Not found.' }, { status: 404 })
  }

  const searchParams = new URL(request.url).searchParams
  const dryRun = searchParams.get('dryRun') === '1'
  const previewEdits = dryRun && searchParams.get('previewEdits') === '1'

  try {
    const report = await runBlogAutoPublish({
      dryRun,
      previewEdits,
      heroImage: (article) =>
        createBlogTitleCardMedia({ excerpt: article.excerpt, title: article.title }),
    })
    console.info(
      '[blog-auto-publish]',
      JSON.stringify({ ...report, planned: report.planned.map(({ editPreview: _, ...item }) => item) }),
    )
    return NextResponse.json(report)
  } catch (error) {
    console.error('[blog-auto-publish] run failed', error)
    return NextResponse.json(
      { message: error instanceof Error ? error.message : 'Auto-publish failed.' },
      { status: 500 },
    )
  }
}
