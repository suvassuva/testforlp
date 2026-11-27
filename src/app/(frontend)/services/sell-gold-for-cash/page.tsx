import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-for-cash'

export const metadata = servicePageMetadata(slug)

export default function SellGoldForCashPage() {
  return <ServiceContentPage slug={slug} />
}
