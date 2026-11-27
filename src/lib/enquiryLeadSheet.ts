import { googleSheetsRequest, quoteSheetTitle } from './googleSheets'

const DEFAULT_SPREADSHEET_ID = '1nsGrGordbRkbXWRov0y3xmS-pRXSTxq2cSdFZx3t1ts'
const ORGANIC_SHEET_TITLE = 'Organic Leads'
const PAID_SHEET_TITLE = 'Paid Leads'

const organicHeaders = [
  'SL No',
  'Source',
  'Source Page URL',
  'Branch ID',
  'Branch Name',
  'State',
  'Name',
  'Contact',
  'Weight',
  'Gold Type',
  'GCLID',
  'UTM Source',
  'UTM Campaign',
  'Keyword',
  'Ad Group ID',
  'Post ID',
  'Post Title',
  'Date',
  'Time',
]

const paidHeaders = [
  'SL No',
  'Source',
  'Source Page URL',
  'Branch ID',
  'Branch Name',
  'City',
  'Area',
  'State',
  'Name',
  'Contact',
  'Weight',
  'Gold Type',
  'Language',
  'Timing',
  'GCLID',
  'UTM Source',
  'UTM Campaign',
  'Keyword',
  'Ad Group ID',
  'Post ID',
  'Post Title',
  'Date',
  'Time',
]

export type EnquiryLeadSheetEntry = {
  adgroupid: string
  area: string
  branchId: string
  branchName: string
  city: string
  contact: string
  date: string
  form: string
  gclid: string
  goldType: string
  language: string
  keyword: string
  name: string
  pageUrl: string
  postId: string
  postTitle: string
  state: string
  time: string
  timing: string
  utmCampaign: string
  utmSource: string
  weight: string
}

type SpreadsheetMetadata = {
  sheets?: Array<{
    properties?: {
      sheetId?: number
      title?: string
    }
  }>
}

let setupPromise: Promise<void> | null = null

function spreadsheetId() {
  return process.env.GOOGLE_LEADS_SPREADSHEET_ID?.trim() || DEFAULT_SPREADSHEET_ID
}

export function isPaidLeadForm(form: string) {
  return form === 'Landing Page'
}

export function ensureEnquiryLeadSheets() {
  setupPromise =
    setupPromise ||
    setupEnquiryLeadSheets().catch((error) => {
      setupPromise = null
      throw error
    })

  return setupPromise
}

async function setupEnquiryLeadSheets() {
  const id = spreadsheetId()
  let metadata = await googleSheetsRequest<SpreadsheetMetadata>(
    `spreadsheets/${id}?fields=sheets.properties`,
  )
  const existingTitles = new Set(
    metadata.sheets?.map(({ properties }) => properties?.title).filter(Boolean) || [],
  )
  const missingTitles = [ORGANIC_SHEET_TITLE, PAID_SHEET_TITLE].filter(
    (title) => !existingTitles.has(title),
  )

  if (missingTitles.length) {
    await googleSheetsRequest(`spreadsheets/${id}:batchUpdate`, {
      body: JSON.stringify({
        requests: missingTitles.map((title) => ({
          addSheet: {
            properties: {
              gridProperties: { frozenRowCount: 1 },
              title,
            },
          },
        })),
      }),
      method: 'POST',
    })

    metadata = await googleSheetsRequest<SpreadsheetMetadata>(
      `spreadsheets/${id}?fields=sheets.properties`,
    )
  }

  await googleSheetsRequest(`spreadsheets/${id}/values:batchClear`, {
    body: JSON.stringify({
      ranges: [
        `${quoteSheetTitle(ORGANIC_SHEET_TITLE)}!A1:Z1`,
        `${quoteSheetTitle(PAID_SHEET_TITLE)}!A1:Z1`,
      ],
    }),
    method: 'POST',
  })

  await Promise.all(
    [
      { headers: organicHeaders, range: 'A1:S1', title: ORGANIC_SHEET_TITLE },
      { headers: paidHeaders, range: 'A1:W1', title: PAID_SHEET_TITLE },
    ].map(({ headers, range: headerRange, title }) => {
      const range = encodeURIComponent(`${quoteSheetTitle(title)}!${headerRange}`)

      return googleSheetsRequest(`spreadsheets/${id}/values/${range}?valueInputOption=RAW`, {
        body: JSON.stringify({ majorDimension: 'ROWS', values: [headers] }),
        method: 'PUT',
      })
    }),
  )

  const sheetIds = new Map(
    metadata.sheets?.map(({ properties }) => [properties?.title, properties?.sheetId]) || [],
  )
  const dataRanges = [
    { endColumnIndex: organicHeaders.length, sheetId: sheetIds.get(ORGANIC_SHEET_TITLE) },
    { endColumnIndex: paidHeaders.length, sheetId: sheetIds.get(PAID_SHEET_TITLE) },
  ]

  if (dataRanges.some(({ sheetId }) => typeof sheetId !== 'number')) {
    throw new Error('Google Sheets lead tabs could not be found after setup.')
  }

  await googleSheetsRequest(`spreadsheets/${id}:batchUpdate`, {
    body: JSON.stringify({
      requests: dataRanges.map(({ endColumnIndex, sheetId }) => ({
        repeatCell: {
          cell: {
            userEnteredFormat: {
              horizontalAlignment: 'LEFT',
            },
          },
          fields: 'userEnteredFormat.horizontalAlignment',
          range: {
            endColumnIndex,
            sheetId,
            startColumnIndex: 0,
            startRowIndex: 1,
          },
        },
      })),
    }),
    method: 'POST',
  })
}

export async function appendEnquiryLeadToSheet(entry: EnquiryLeadSheetEntry) {
  await ensureEnquiryLeadSheets()

  const channel = isPaidLeadForm(entry.form) ? 'Paid' : 'Organic'
  const title = channel === 'Paid' ? PAID_SHEET_TITLE : ORGANIC_SHEET_TITLE
  const range = encodeURIComponent(
    `${quoteSheetTitle(title)}!${channel === 'Paid' ? 'A:W' : 'A:S'}`,
  )
  const values = channel === 'Paid' ? paidValues(entry) : organicValues(entry)
  const expectedColumnCount = channel === 'Paid' ? paidHeaders.length : organicHeaders.length

  if (values.length !== expectedColumnCount) {
    throw new Error(
      `${channel} lead row has ${values.length} values for ${expectedColumnCount} sheet columns.`,
    )
  }

  const result = await googleSheetsRequest<{ updates?: { updatedRange?: string } }>(
    `spreadsheets/${spreadsheetId()}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: [values],
      }),
      method: 'POST',
    },
  )

  const appendedRow = getAppendedRow(result.updates?.updatedRange)

  if (!appendedRow) {
    throw new Error('Google Sheets did not report the appended lead row.')
  }

  const serialRange = encodeURIComponent(`${quoteSheetTitle(title)}!A${appendedRow}`)
  await googleSheetsRequest(
    `spreadsheets/${spreadsheetId()}/values/${serialRange}?valueInputOption=USER_ENTERED`,
    {
      body: JSON.stringify({ majorDimension: 'ROWS', values: [['=ROW()-1']] }),
      method: 'PUT',
    },
  )
}

function organicValues(entry: EnquiryLeadSheetEntry) {
  return [
    '',
    entry.form,
    entry.pageUrl,
    entry.branchId,
    entry.branchName,
    entry.state,
    entry.name,
    normalizeIndianPhone(entry.contact),
    numericWeight(entry.weight),
    entry.goldType,
    entry.gclid,
    entry.utmSource,
    entry.utmCampaign,
    entry.keyword,
    entry.adgroupid,
    entry.postId,
    entry.postTitle,
    entry.date,
    entry.time,
  ]
}

function paidValues(entry: EnquiryLeadSheetEntry) {
  return [
    '',
    entry.form,
    entry.pageUrl,
    entry.branchId,
    entry.branchName,
    entry.city,
    entry.area,
    entry.state,
    entry.name,
    normalizeIndianPhone(entry.contact),
    numericWeight(entry.weight),
    entry.goldType,
    entry.language,
    entry.timing,
    entry.gclid,
    entry.utmSource,
    entry.utmCampaign,
    entry.keyword,
    entry.adgroupid,
    entry.postId,
    entry.postTitle,
    entry.date,
    entry.time,
  ]
}

function getAppendedRow(updatedRange?: string) {
  const match = /![A-Z]+(\d+):[A-Z]+\d+$/.exec(updatedRange || '')
  return match ? Number(match[1]) : null
}

function numericWeight(weight: string) {
  return weight ? Number(weight) : ''
}

function normalizeIndianPhone(contact: string) {
  const digits = contact.replace(/\D/g, '')

  if (digits.length === 10) return `+91${digits}`
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`

  return contact
}
