import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-coins'

export const metadata = servicePageMetadata(slug)

export default function SellGoldCoinsPage() {
  return <ServiceContentPage slug={slug} />
}
