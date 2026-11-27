import type { BranchStructuredDataSource } from '@/lib/branchStructuredData'
import { buildBranchStructuredData } from '@/lib/branchStructuredData'
import { serializeStructuredData } from '@/lib/articleStructuredData'

export function BranchStructuredData({ branch }: { branch: BranchStructuredDataSource }) {
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: serializeStructuredData(buildBranchStructuredData(branch)),
      }}
      id={`branch-structured-data-${branch.branch_id || 'location'}`}
      type="application/ld+json"
    />
  )
}
