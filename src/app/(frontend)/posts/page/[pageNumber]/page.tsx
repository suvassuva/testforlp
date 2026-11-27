import { permanentRedirect } from 'next/navigation'

type Args = { params: Promise<{ pageNumber: string }> }

export default async function LegacyPostsPaginationPage({ params }: Args) {
  const { pageNumber } = await params
  permanentRedirect(`/blogs/page/${pageNumber}`)
}
