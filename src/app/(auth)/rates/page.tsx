import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default function RatesRedirectPage() {
  redirect('/selling/gold/rates')
}
