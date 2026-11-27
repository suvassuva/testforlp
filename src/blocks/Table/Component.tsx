import type { TableBlock as TableBlockProps } from '@/payload-types'

import { cn } from '@/utilities/ui'
import React from 'react'

type Props = {
  className?: string
} & TableBlockProps

export const TableBlock: React.FC<Props> = ({ className, hasHeaderRow, rows }) => {
  if (!rows?.length) return null

  const [headerRow, ...bodyRows] = hasHeaderRow ? rows : [null, ...rows]

  return (
    <div className={cn('not-prose my-8 w-full overflow-x-auto rounded-lg border border-[#d7e4e0]', className)}>
      <table className="w-full border-collapse text-left text-sm">
        {headerRow ? (
          <thead>
            <tr className="bg-[#287f71] text-white">
              {headerRow.cells?.map((cell, index) => (
                <th className="px-4 py-3 font-semibold" key={index}>
                  {cell.text}
                </th>
              ))}
            </tr>
          </thead>
        ) : null}
        <tbody>
          {bodyRows.map(
            (row, rowIndex) =>
              row && (
                <tr
                  className={rowIndex % 2 === 0 ? 'bg-white' : 'bg-[#f0f7f5]'}
                  key={rowIndex}
                >
                  {row.cells?.map((cell, cellIndex) => (
                    <td className="border-t border-[#e3e8ee] px-4 py-3 text-[#29364d]" key={cellIndex}>
                      {cell.text}
                    </td>
                  ))}
                </tr>
              ),
          )}
        </tbody>
      </table>
    </div>
  )
}
