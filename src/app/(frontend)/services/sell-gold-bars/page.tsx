import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-bars'

export const metadata = servicePageMetadata(slug)

export default function SellGoldBarsPage() {
  return <ServiceContentPage slug={slug} />
}
