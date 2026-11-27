import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold'

export const metadata = servicePageMetadata(slug)

export default function SellGoldPage() {
  return <ServiceContentPage slug={slug} />
}
