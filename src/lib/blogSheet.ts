import { createHash } from 'node:crypto'

import { googleSheetsRequest, quoteSheetTitle } from './googleSheets'

type CellColor = {
  blue?: number
  green?: number
  red?: number
}

type GridCell = {
  chipRuns?: Array<{ chip?: { richLinkProperties?: { uri?: string } } }>
  effectiveFormat?: {
    backgroundColor?: CellColor
    backgroundColorStyle?: { rgbColor?: CellColor }
  }
  effectiveValue?: { stringValue?: string }
  formattedValue?: string
  hyperlink?: string
  note?: string
  userEnteredFormat?: {
    backgroundColor?: CellColor
    backgroundColorStyle?: { rgbColor?: CellColor }
  }
}

type RichContentCell = {
  backgroundColor?: CellColor
  formattedValue: string
  hyperlink: string
  note: string
  row: number
  stringValue: string
}

export type BlogSheetPost = {
  blogNumber: number
  canonical: string
  content: string
  contentLink: string
  contentRow: number
  fingerprint: string
  headerRow: number
  id: string
  keyword: string
  marker: string
  markerRow: number
  markerType: 'BLOG' | 'PAGE'
  metaDescription: string
  metaTitle: string
  monthlyVolume: string
  primaryRow: number
  published: boolean
  role: string
  schemas: string
  secondaryKeywords: string[]
  slug: string
  title: string
  /** True when the content cell is the bright "uploaded" green (#00ff00). */
  uploadMarked: boolean
}

export type BlogSheetData = {
  posts: BlogSheetPost[]
  sheetGid: number
  sheetTitle: string
  spreadsheetId: string
  spreadsheetTitle: string
}

export type BlogSheetEditableFields = Pick<
  BlogSheetPost,
  | 'canonical'
  | 'content'
  | 'keyword'
  | 'metaDescription'
  | 'metaTitle'
  | 'monthlyVolume'
  | 'role'
  | 'schemas'
  | 'slug'
  | 'title'
>

const headerAliases: Record<keyof BlogSheetEditableFields, string[]> = {
  canonical: ['canonical', 'canonical url'],
  content: ['content', 'template', 'article', 'blog content'],
  keyword: ['keyword', 'primary keyword', 'keyphrase'],
  metaDescription: ['meta description', 'seo description'],
  metaTitle: ['meta title', 'seo title'],
  monthlyVolume: ['monthly volume', 'volume', 'search volume'],
  role: ['role', 'keyword role'],
  schemas: ['schemas', 'schema', 'schema markup'],
  slug: ['url slug', 'slug', 'url'],
  title: ['h1 / title', 'h1/title', 'h1 title', 'title', 'h1'],
}

function normalize(value: unknown) {
  return String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

function cell(row: string[] | undefined, index: number) {
  return index >= 0 ? String(row?.[index] ?? '').trim() : ''
}

function columnIndex(headers: string[], field: keyof BlogSheetEditableFields) {
  const aliases = headerAliases[field]
  const index = headers.findIndex((header) => aliases.includes(normalize(header)))

  if (
    index < 0 &&
    field === 'content' &&
    headers.length >= 10 &&
    headerAliases.keyword.includes(normalize(headers[0])) &&
    headerAliases.role.includes(normalize(headers[2])) &&
    headerAliases.slug.includes(normalize(headers[3])) &&
    headerAliases.title.includes(normalize(headers[4]))
  ) {
    return 9
  }

  return index
}

function isGreen(cellData: RichContentCell | undefined) {
  const color = cellData?.backgroundColor
  if (!color || color.green === undefined) return false

  const red = Number(color.red || 0)
  const green = Number(color.green || 0)
  const blue = Number(color.blue || 0)

  return green >= 0.5 && green > red + 0.04 && green >= blue
}

// The bright green (#00ff00) the team paints on a blog's content cell once it
// is live. Deliberately stricter than isGreen: the agency also uses a pale
// green (#e2efda) that isGreen accepts but that does not mean "uploaded".
export const UPLOADED_GREEN = { blue: 0, green: 1, red: 0 } as const

export function isUploadedGreen(color: CellColor | undefined) {
  if (!color) return false

  return (
    Number(color.green || 0) >= 0.9 &&
    Number(color.red || 0) <= 0.25 &&
    Number(color.blue || 0) <= 0.25
  )
}

function fingerprint(fields: BlogSheetEditableFields & { published?: boolean }) {
  return createHash('sha256').update(JSON.stringify(fields)).digest('hex')
}

function markerDetails(value: string) {
  const match = value.trim().match(/^(BLOG|PAGE)\s*(\d+)\s*[:.-]?\s*(.*)$/i)

  if (!match) return null

  return {
    blogNumber: Number(match[2]),
    markerTitle: match[3].trim(),
    markerType: match[1].toUpperCase() as 'BLOG' | 'PAGE',
  }
}

function contentCellLink(cellData: RichContentCell | undefined) {
  return cellData?.hyperlink || ''
}

function isBlogHeaderRow(row: string[]) {
  const normalized = row.map(normalize)

  return (
    normalized.some((value) => headerAliases.content.includes(value)) ||
    (
      normalized.some((value) => headerAliases.keyword.includes(value)) &&
      normalized.some((value) => headerAliases.role.includes(value)) &&
      normalized.some((value) => headerAliases.slug.includes(value)) &&
      normalized.some((value) => headerAliases.title.includes(value))
    )
  )
}

export function parseBlogSheetRows(
  values: string[][],
  richContentCells: RichContentCell[] = [],
): BlogSheetPost[] {
  const richByRow = new Map(richContentCells.map((item) => [item.row, item]))
  const markers = values
    .map((row, index) => ({ details: markerDetails(row.find((value) => markerDetails(value)) || ''), index }))
    .filter((item): item is { details: NonNullable<ReturnType<typeof markerDetails>>; index: number } =>
      Boolean(item.details),
    )

  return markers.flatMap(({ details, index }, markerIndex) => {
    const nextMarkerIndex = markers[markerIndex + 1]?.index ?? values.length
    const headerIndex = values
      .slice(index + 1, nextMarkerIndex)
      .findIndex(isBlogHeaderRow)

    if (headerIndex < 0) return []

    const absoluteHeaderIndex = index + 1 + headerIndex
    const headers = values[absoluteHeaderIndex] || []
    const rows = values.slice(absoluteHeaderIndex + 1, nextMarkerIndex)
    const roleIndex = columnIndex(headers, 'role')
    const titleIndex = columnIndex(headers, 'title')
    const contentIndex = columnIndex(headers, 'content')
    const primaryOffset = rows.findIndex((row) => normalize(cell(row, roleIndex)) === 'primary')
    const fallbackOffset = rows.findIndex((row) => Boolean(cell(row, titleIndex)))
    const effectivePrimaryOffset = primaryOffset >= 0 ? primaryOffset : fallbackOffset

    if (effectivePrimaryOffset < 0) return []

    const primaryRow = rows[effectivePrimaryOffset] || []
    const primaryRowNumber = absoluteHeaderIndex + 2 + effectivePrimaryOffset
    const blockRowNumbers = rows.map((_, rowIndex) => absoluteHeaderIndex + 2 + rowIndex)
    const contentCandidates = blockRowNumbers.map((rowNumber, rowIndex) => {
      const rich = richByRow.get(rowNumber)
      const raw = cell(rows[rowIndex], contentIndex)
      const value = [rich?.note, rich?.stringValue, rich?.formattedValue, raw]
        .map((item) => String(item || '').trim())
        .sort((left, right) => right.length - left.length)[0]

      return { link: contentCellLink(rich), rowNumber, value }
    })
    const selectedContent =
      contentCandidates.find((candidate) => candidate.link) ||
      contentCandidates.sort((left, right) => right.value.length - left.value.length)[0]
    const editableFields: BlogSheetEditableFields = {
      canonical: cell(primaryRow, columnIndex(headers, 'canonical')),
      content: selectedContent?.value || '',
      keyword: cell(primaryRow, columnIndex(headers, 'keyword')),
      metaDescription: cell(primaryRow, columnIndex(headers, 'metaDescription')),
      metaTitle: cell(primaryRow, columnIndex(headers, 'metaTitle')),
      monthlyVolume: cell(primaryRow, columnIndex(headers, 'monthlyVolume')),
      role: cell(primaryRow, roleIndex),
      schemas: cell(primaryRow, columnIndex(headers, 'schemas')),
      slug: cell(primaryRow, columnIndex(headers, 'slug')),
      title: cell(primaryRow, titleIndex) || details.markerTitle,
    }
    const markerRow = index + 1
    const contentRow = selectedContent?.rowNumber || primaryRowNumber
    const published = blockRowNumbers.some((rowNumber) => isGreen(richByRow.get(rowNumber)))
    const uploadMarked = isUploadedGreen(richByRow.get(contentRow)?.backgroundColor)

    return [
      {
        ...editableFields,
        blogNumber: details.blogNumber,
        contentLink: selectedContent?.link || '',
        contentRow,
        fingerprint: fingerprint({ ...editableFields, published }),
        headerRow: absoluteHeaderIndex + 1,
        id: `${markerRow}:${primaryRowNumber}:${contentRow}`,
        marker: values[index]?.find((value) => markerDetails(value)) || '',
        markerRow,
        markerType: details.markerType,
        primaryRow: primaryRowNumber,
        published,
        secondaryKeywords: rows
          .filter((row) => normalize(cell(row, roleIndex)) === 'secondary')
          .map((row) => cell(row, columnIndex(headers, 'keyword')))
          .filter(Boolean),
        uploadMarked,
      },
    ]
  })
}

function configuration() {
  const spreadsheetId = process.env.GOOGLE_BLOG_SPREADSHEET_ID?.trim()
  const sheetGid = Number(process.env.GOOGLE_BLOG_SHEET_GID)

  if (!spreadsheetId || !Number.isInteger(sheetGid)) {
    throw new Error('GOOGLE_BLOG_SPREADSHEET_ID and GOOGLE_BLOG_SHEET_GID must be configured.')
  }

  return { sheetGid, spreadsheetId }
}

type SpreadsheetMetadata = {
  properties?: { title?: string }
  sheets?: Array<{
    properties?: { sheetId?: number; title?: string }
  }>
}

// Worksheet titles change very rarely; caching the metadata lookup saves one
// Google API round-trip on nearly every dashboard load.
const SHEET_IDENTITY_TTL_MS = 15 * 60 * 1000
const sheetIdentityCache = new Map<
  string,
  { expiresAt: number; promise: Promise<{ sheetTitle: string; spreadsheetTitle: string }> }
>()

async function getSheetIdentity(spreadsheetId: string, sheetGid: number) {
  const cacheKey = `${spreadsheetId}:${sheetGid}`
  const cached = sheetIdentityCache.get(cacheKey)
  if (cached && cached.expiresAt > Date.now()) return cached.promise

  const promise = (async () => {
    const metadata = await googleSheetsRequest<SpreadsheetMetadata>(
      `spreadsheets/${spreadsheetId}?fields=properties.title,sheets.properties`,
    )
    const sheet = metadata.sheets?.find((item) => item.properties?.sheetId === sheetGid)
    const sheetTitle = sheet?.properties?.title

    if (!sheetTitle) {
      throw new Error(`No worksheet with gid ${sheetGid} was found.`)
    }

    return {
      sheetTitle,
      spreadsheetTitle: metadata.properties?.title || 'Blog content',
    }
  })().catch((error) => {
    sheetIdentityCache.delete(cacheKey)
    throw error
  })

  sheetIdentityCache.set(cacheKey, {
    expiresAt: Date.now() + SHEET_IDENTITY_TTL_MS,
    promise,
  })

  return promise
}

async function getValues(spreadsheetId: string, sheetTitle: string) {
  const range = encodeURIComponent(`${quoteSheetTitle(sheetTitle)}!A:Z`)
  const payload = await googleSheetsRequest<{ values?: string[][] }>(
    `spreadsheets/${spreadsheetId}/values/${range}?majorDimension=ROWS`,
  )

  return payload.values || []
}

async function getRichContentCells(spreadsheetId: string, sheetTitle: string) {
  // Whole-column range: no dependency on the values response, so this request
  // can run in parallel with getValues instead of after it.
  const range = encodeURIComponent(`${quoteSheetTitle(sheetTitle)}!J:J`)
  const fields = encodeURIComponent(
    'sheets(data(startRow,rowData(values(formattedValue,effectiveValue,hyperlink,note,chipRuns,effectiveFormat(backgroundColor,backgroundColorStyle),userEnteredFormat(backgroundColor,backgroundColorStyle)))))',
  )
  const payload = await googleSheetsRequest<{
    sheets?: Array<{
      data?: Array<{ rowData?: Array<{ values?: GridCell[] }>; startRow?: number }>
    }>
  }>(
    `spreadsheets/${spreadsheetId}?includeGridData=true&ranges=${range}&fields=${fields}`,
  )
  const data = payload.sheets?.[0]?.data?.[0]
  const startRow = data?.startRow || 0

  return (data?.rowData || []).flatMap((row, index): RichContentCell[] => {
    const value = row.values?.[0]
    if (!value) return []

    const hyperlink =
      value.hyperlink ||
      value.chipRuns
        ?.map((run) => run.chip?.richLinkProperties?.uri)
        .find((item): item is string => Boolean(item)) ||
      ''
    const backgroundColor =
      value.effectiveFormat?.backgroundColorStyle?.rgbColor ||
      value.effectiveFormat?.backgroundColor ||
      value.userEnteredFormat?.backgroundColorStyle?.rgbColor ||
      value.userEnteredFormat?.backgroundColor

    return [
      {
        backgroundColor,
        formattedValue: value.formattedValue || '',
        hyperlink,
        note: value.note || '',
        row: startRow + index + 1,
        stringValue: value.effectiveValue?.stringValue || '',
      },
    ]
  })
}

export async function getBlogSheetData(): Promise<BlogSheetData> {
  const { sheetGid, spreadsheetId } = configuration()
  const { sheetTitle, spreadsheetTitle } = await getSheetIdentity(spreadsheetId, sheetGid)
  const [values, richContentCells] = await Promise.all([
    getValues(spreadsheetId, sheetTitle),
    getRichContentCells(spreadsheetId, sheetTitle),
  ])

  return {
    posts: parseBlogSheetRows(values, richContentCells),
    sheetGid,
    sheetTitle,
    spreadsheetId,
    spreadsheetTitle,
  }
}

// Column J holds the Google Doc link; it is the cell the team colours.
const CONTENT_COLUMN_INDEX = 9

/**
 * Paints a blog's content cell the bright "uploaded" green. Only the
 * background colour of that single cell is changed.
 */
export async function markBlogRowUploaded(input: {
  contentRow: number
  sheetGid: number
  spreadsheetId: string
}) {
  if (!Number.isInteger(input.contentRow) || input.contentRow < 1) {
    throw new Error(`Invalid sheet row ${input.contentRow}.`)
  }

  await googleSheetsRequest(`spreadsheets/${input.spreadsheetId}:batchUpdate`, {
    body: JSON.stringify({
      requests: [
        {
          repeatCell: {
            cell: { userEnteredFormat: { backgroundColor: UPLOADED_GREEN } },
            fields: 'userEnteredFormat.backgroundColor',
            range: {
              endColumnIndex: CONTENT_COLUMN_INDEX + 1,
              endRowIndex: input.contentRow,
              sheetId: input.sheetGid,
              startColumnIndex: CONTENT_COLUMN_INDEX,
              startRowIndex: input.contentRow - 1,
            },
          },
        },
      ],
    }),
    method: 'POST',
  })
}
