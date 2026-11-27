import { googleSheetsRequest, quoteSheetTitle } from './googleSheets'

const DEFAULT_SPREADSHEET_ID = '1nsGrGordbRkbXWRov0y3xmS-pRXSTxq2cSdFZx3t1ts'
const DEFAULT_SHEET_GID = 1565491672

export type EnquirySheetEntry = {
  adgroupid: string
  area: string
  city: string
  contact: string
  form: string
  gclid: string
  goldType: string
  keyword: string
  name: string
  state: string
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

let landingSheetTitlePromise: Promise<string> | null = null

function configuration() {
  const spreadsheetId =
    process.env.GOOGLE_LP_SPREADSHEET_ID?.trim() ||
    process.env.GOOGLE_ENQUIRY_SPREADSHEET_ID?.trim() ||
    DEFAULT_SPREADSHEET_ID
  const configuredGid = Number(
    process.env.GOOGLE_LP_SHEET_GID || process.env.GOOGLE_ENQUIRY_SHEET_GID || DEFAULT_SHEET_GID,
  )
  const sheetGid = Number.isInteger(configuredGid) ? configuredGid : DEFAULT_SHEET_GID

  return { sheetGid, spreadsheetId }
}

function getLandingSheetTitle(spreadsheetId: string, sheetGid: number) {
  landingSheetTitlePromise =
    landingSheetTitlePromise ||
    googleSheetsRequest<SpreadsheetMetadata>(
      `spreadsheets/${spreadsheetId}?fields=sheets.properties`,
    )
      .then((metadata) => {
        const sheet = metadata.sheets?.find(({ properties }) => properties?.sheetId === sheetGid)
        const title = sheet?.properties?.title

        if (!title) throw new Error(`Google Sheet tab ${sheetGid} was not found.`)
        return title
      })
      .catch((error) => {
        landingSheetTitlePromise = null
        throw error
      })

  return landingSheetTitlePromise
}

function indiaTimestamp() {
  return new Intl.DateTimeFormat('en-US', {
    day: 'numeric',
    hour: '2-digit',
    hour12: false,
    minute: '2-digit',
    month: 'numeric',
    second: '2-digit',
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
  }).format(new Date())
}

export async function appendEnquiryToSheet(entry: EnquirySheetEntry) {
  const { sheetGid, spreadsheetId } = configuration()
  const sheetTitle = await getLandingSheetTitle(spreadsheetId, sheetGid)
  const range = encodeURIComponent(`${quoteSheetTitle(sheetTitle)}!A:N`)

  await googleSheetsRequest(
    `spreadsheets/${spreadsheetId}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    {
      body: JSON.stringify({
        majorDimension: 'ROWS',
        values: [
          [
            indiaTimestamp(),
            entry.name,
            entry.contact,
            entry.gclid,
            entry.goldType,
            entry.state,
            entry.city,
            entry.area,
            entry.utmSource,
            entry.utmCampaign,
            entry.keyword,
            entry.adgroupid,
            entry.form,
            entry.weight ? Number(entry.weight) : '',
          ],
        ],
      }),
      method: 'POST',
    },
  )
}
