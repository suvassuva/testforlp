'use client'

export const defaultMetaKeyword =
  'Best Gold Buyers,Sell Gold Today,Cash For Gold,Release Pledged Gold,Instant Cash For Gold,Old gold buyers,Sell Gold,Trusted Gold Buyers'

export function KeywordBadges({ value }: { value: string }) {
  const keywords = value
    .split(',')
    .map((keyword) => keyword.trim())
    .filter(Boolean)

  if (keywords.length === 0) {
    return <span>-</span>
  }

  return (
    <div className="flex max-w-full flex-wrap gap-1.5">
      {keywords.map((keyword) => (
        <span
          className="inline-flex rounded-full bg-[#e6f1ef] px-2.5 py-1 text-xs font-semibold text-[#287f71] ring-1 ring-[#287f71]/20"
          key={keyword}
        >
          {keyword}
        </span>
      ))}
    </div>
  )
}
