import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-online'

export const metadata = servicePageMetadata(slug)

export default function SellGoldOnlinePage() {
  return <ServiceContentPage slug={slug} />
}
