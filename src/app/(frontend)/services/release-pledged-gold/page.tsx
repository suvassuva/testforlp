import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'release-pledged-gold'

export const metadata = servicePageMetadata(slug)

export default function ReleasePledgedGoldPage() {
  return <ServiceContentPage slug={slug} />
}
