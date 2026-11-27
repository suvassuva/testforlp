import { ServiceContentPage, servicePageMetadata } from '../ServiceContentPage'

const slug = 'sell-gold-jewellery'

export const metadata = servicePageMetadata(slug)

export default function SellGoldJewelleryPage() {
  return <ServiceContentPage slug={slug} />
}
