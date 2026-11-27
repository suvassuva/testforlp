import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'gold-buying'

export const metadata = servicePageMetadata(slug)

export default function GoldBuyingPage() {
  return <ServiceContentPage slug={slug} />
}
