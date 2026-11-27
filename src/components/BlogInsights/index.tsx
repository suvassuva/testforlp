import { BlogArchive, type BlogPost } from '@/components/BlogArchive'

export function BlogInsights({ posts }: { posts: BlogPost[] }) {
  return <BlogArchive posts={posts} variant="related" />
}
