import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-calculator'

export const metadata = servicePageMetadata(slug)

export default function SellGoldCalculatorPage() {
  return <ServiceContentPage slug={slug} />
}
