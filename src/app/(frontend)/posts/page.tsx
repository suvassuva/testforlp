import { permanentRedirect } from 'next/navigation'

export default function LegacyPostsPage() {
  permanentRedirect('/blogs')
}
