import { createBlogMedia } from './blogReview'
import { renderBlogTitleCard } from './blogTitleCardRender'

/** Creates the featured image in the media library and returns its id. */
export async function createBlogTitleCardMedia(input: { excerpt: string; title: string }) {
  const png = await renderBlogTitleCard(input.title)
  const file = new File([new Uint8Array(png)], 'blog-title-card.png', { type: 'image/png' })
  const media = await createBlogMedia({
    alt: input.title,
    caption: '',
    description: input.excerpt,
    file,
    title: input.title,
  })

  return Number(media.id)
}
