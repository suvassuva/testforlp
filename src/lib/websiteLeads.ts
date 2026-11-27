const DEFAULT_WEBSITE_LEADS_API_URL =
  'https://atticagold.xyz/api/website-leads/form-receiver'

const websiteLeadForms = new Set([
  'About Us',
  'Branch',
  'Contact Us',
  'Home Page',
  'Landing Page',
  'Online Gold Rate',
  'Release Pledged Gold Page',
  'Service Page',
  'Sell Gold Page',
  'WhatsApp',
])

export type WebsiteLeadEntry = {
  area: string
  branchId: string
  branchName: string
  city: string
  contact: string
  date: string
  form: string
  goldType: string
  language: string
  name: string
  serialNumber: string
  state: string
  time: string
  timing: string
  weight: string
}

export function shouldSendWebsiteLead(form: string) {
  return websiteLeadForms.has(form)
}

function requiredExternalValue(value: string) {
  return value.trim() || '-'
}

function optionalExternalValue(value: string) {
  return value.trim() || null
}

export async function sendWebsiteLead(entry: WebsiteLeadEntry) {
  if (!shouldSendWebsiteLead(entry.form)) return

  const apiUrl = process.env.WEBSITE_LEADS_API_URL?.trim() || DEFAULT_WEBSITE_LEADS_API_URL
  const accessToken =
    process.env.WEBSITE_LEADS_ACCESS_TOKEN?.trim() || process.env.ENQUIRY_API_SECRET?.trim()

  if (!accessToken) {
    console.error('Website leads API token is not configured.')
    return
  }

  try {
    const response = await fetch(apiUrl, {
      body: JSON.stringify({
        'SL No': requiredExternalValue(entry.serialNumber),
        Form: requiredExternalValue(entry.form),
        'Branch ID': optionalExternalValue(entry.branchId),
        'Branch Name': optionalExternalValue(entry.branchName),
        City: optionalExternalValue(entry.city),
        Area: optionalExternalValue(entry.area),
        State: requiredExternalValue(entry.state),
        Name: requiredExternalValue(entry.name),
        Contact: requiredExternalValue(entry.contact),
        Weight: requiredExternalValue(entry.weight),
        'Gold Type': requiredExternalValue(entry.goldType),
        Language: optionalExternalValue(entry.language),
        Timing: optionalExternalValue(entry.timing),
        Date: requiredExternalValue(entry.date),
        Time: requiredExternalValue(entry.time),
      }),
      cache: 'no-store',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      method: 'POST',
    })

    if (!response.ok) {
      const responseText = await response.text().catch(() => '')
      console.error(
        `Website leads API rejected ${entry.form} lead ${entry.serialNumber}: ${response.status} ${responseText}`,
      )
    }
  } catch (error) {
    console.error(
      `Website leads API request failed for ${entry.form} lead ${entry.serialNumber}.`,
      error,
    )
  }
}
