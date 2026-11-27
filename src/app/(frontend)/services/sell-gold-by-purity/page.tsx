import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-by-purity'

export const metadata = servicePageMetadata(slug)

export default function SellGoldByPurityPage() {
  return <ServiceContentPage slug={slug} />
}
