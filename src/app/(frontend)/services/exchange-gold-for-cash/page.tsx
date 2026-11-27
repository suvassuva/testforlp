import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'exchange-gold-for-cash'

export const metadata = servicePageMetadata(slug)

export default function ExchangeGoldForCashPage() {
  return <ServiceContentPage slug={slug} />
}
