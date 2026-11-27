import type { HeadingTagType } from '@lexical/rich-text'

export const BLOG_CONTENT_HEADING_SIZES: HeadingTagType[] = ['h2', 'h3', 'h4']

export function getArticleHeadingTag(tag: HeadingTagType): HeadingTagType {
  return tag === 'h1' ? 'h2' : tag
}
