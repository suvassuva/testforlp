import type { EnquiryLeadSheetEntry } from './enquiryLeadSheet'
import { googleSheetsRequest, quoteSheetTitle } from './googleSheets'

const DEFAULT_BLOG_LEADS_SPREADSHEET_ID = '1679FWSDyXXq86SOb_CovZadSrh4q9vaeVLlKZc6ZH18'
const BLOG_LEADS_SHEET_TITLE = 'Blog Leads'

const blogLeadHeaders = [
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
  return process.env.GOOGLE_BLOG_LEADS_SPREADSHEET_ID?.trim() || DEFAULT_BLOG_LEADS_SPREADSHEET_ID
}

export function isBlogLeadForm(form: string) {
  return form === 'Blog Page' || form === 'Blog Valuation Form'
}

export function ensureBlogLeadSheet() {
  setupPromise =
    setupPromise ||
    setupBlogLeadSheet().catch((error) => {
      setupPromise = null
      throw error
    })

  return setupPromise
}

async function setupBlogLeadSheet() {
  const id = spreadsheetId()
  let metadata = await googleSheetsRequest<SpreadsheetMetadata>(
    `spreadsheets/${id}?fields=sheets.properties`,
  )
  let sheetId = metadata.sheets?.find(
    ({ properties }) => properties?.title === BLOG_LEADS_SHEET_TITLE,
  )?.properties?.sheetId

  if (typeof sheetId !== 'number') {
    await googleSheetsRequest(`spreadsheets/${id}:batchUpdate`, {
      body: JSON.stringify({
        requests: [
          {
            addSheet: {
              properties: {
                gridProperties: { frozenRowCount: 1 },
                title: BLOG_LEADS_SHEET_TITLE,
              },
            },
          },
        ],
      }),
      method: 'POST',
    })

    metadata = await googleSheetsRequest<SpreadsheetMetadata>(
      `spreadsheets/${id}?fields=sheets.properties`,
    )
    sheetId = metadata.sheets?.find(
      ({ properties }) => properties?.title === BLOG_LEADS_SHEET_TITLE,
    )?.properties?.sheetId
  }

  if (typeof sheetId !== 'number') {
    throw new Error('The Blog Leads tab could not be found after setup.')
  }

  const headerRange = encodeURIComponent(`${quoteSheetTitle(BLOG_LEADS_SHEET_TITLE)}!A1:S1`)
  await googleSheetsRequest(`spreadsheets/${id}/values/${headerRange}?valueInputOption=RAW`, {
    body: JSON.stringify({ majorDimension: 'ROWS', values: [blogLeadHeaders] }),
    method: 'PUT',
  })

  await googleSheetsRequest(`spreadsheets/${id}:batchUpdate`, {
    body: JSON.stringify({
      requests: [
        {
          repeatCell: {
            cell: {
              userEnteredFormat: {
                horizontalAlignment: 'LEFT',
              },
            },
            fields: 'userEnteredFormat.horizontalAlignment',
            range: {
              endColumnIndex: blogLeadHeaders.length,
              sheetId,
              startColumnIndex: 0,
              startRowIndex: 1,
            },
          },
        },
      ],
    }),
    method: 'POST',
  })
}

export async function appendBlogLeadToSheet(entry: EnquiryLeadSheetEntry) {
  await ensureBlogLeadSheet()

  const values = [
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

  if (values.length !== blogLeadHeaders.length) {
    throw new Error(
      `Blog lead row has ${values.length} values for ${blogLeadHeaders.length} sheet columns.`,
    )
  }

  const range = encodeURIComponent(`${quoteSheetTitle(BLOG_LEADS_SHEET_TITLE)}!A:S`)
  const result = await googleSheetsRequest<{ updates?: { updatedRange?: string } }>(
    `spreadsheets/${spreadsheetId()}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      body: JSON.stringify({ majorDimension: 'ROWS', values: [values] }),
      method: 'POST',
    },
  )
  const appendedRow = getAppendedRow(result.updates?.updatedRange)

  if (!appendedRow) {
    throw new Error('Google Sheets did not report the appended blog lead row.')
  }

  const serialRange = encodeURIComponent(
    `${quoteSheetTitle(BLOG_LEADS_SHEET_TITLE)}!A${appendedRow}`,
  )
  await googleSheetsRequest(
    `spreadsheets/${spreadsheetId()}/values/${serialRange}?valueInputOption=USER_ENTERED`,
    {
      body: JSON.stringify({ majorDimension: 'ROWS', values: [['=ROW()-1']] }),
      method: 'PUT',
    },
  )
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
