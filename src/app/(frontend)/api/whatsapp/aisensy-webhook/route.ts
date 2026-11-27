import { NextRequest, NextResponse, after } from 'next/server'
import { Pool } from 'pg'

import { appendEnquiryLeadToSheet } from '@/lib/enquiryLeadSheet'
import { sendWebsiteLead } from '@/lib/websiteLeads'
import {
  WHATSAPP_LEAD_FORM,
  type WhatsAppLead,
  extractWhatsAppLeads,
  isAuthorizedWebhookToken,
  isValidAiSensySignature,
  whatsAppSubmissionId,
} from '@/lib/whatsappLeads'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

/**
 * AiSensy "incoming message" webhook. Every customer who messages the business
 * WhatsApp number becomes one lead per day: saved to public.enquiry with form
 * "WhatsApp", pushed to the call-centre form receiver for outbound calling, and
 * added to the leads Google Sheet.
 *
 * Configure in AiSensy with the URL
 *   https://www.atticagoldcompany.com/api/whatsapp/aisensy-webhook
 * and AISENSY_WEBHOOK_SECRET as the webhook's shared secret (requests are then
 * checked via X-AiSensy-Signature). Appending ?token=<secret> also works where
 * a signature is not sent. The route stays disabled (503) until the secret is set.
 *
 * AiSensy expects a 2xx within 5s, so the lead is saved and forwarded after the
 * response is sent.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.AISENSY_WEBHOOK_SECRET
  if (!expected?.trim()) {
    return NextResponse.json({ message: 'WhatsApp webhook is not enabled' }, { status: 503 })
  }

  let rawBody: string
  try {
    rawBody = await request.text()
  } catch {
    return NextResponse.json({ message: 'Invalid body' }, { status: 400 })
  }
  if (rawBody.length > 200_000) {
    return NextResponse.json({ message: 'Payload too large' }, { status: 413 })
  }

  const token =
    request.nextUrl.searchParams.get('token')?.trim() ||
    request.headers.get('x-webhook-secret')?.trim() ||
    ''
  const signature = request.headers.get('x-aisensy-signature') || ''
  const authorized =
    isValidAiSensySignature(rawBody, signature, expected) ||
    isAuthorizedWebhookToken(token, expected)
  if (!authorized) {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }

  let payload: unknown
  try {
    payload = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ message: 'Invalid JSON' }, { status: 400 })
  }

  // Delivery/read statuses carry no customer message and yield no leads.
  const leads = extractWhatsAppLeads(payload)
  if (leads.length) {
    after(async () => {
      for (const lead of leads) {
        try {
          await saveAndForwardLead(lead)
        } catch (error) {
          console.error('WhatsApp lead could not be saved.', error)
        }
      }
    })
  }

  return NextResponse.json({ ok: true, leads: leads.length })
}

async function saveAndForwardLead(lead: WhatsAppLead) {
  const submissionId = whatsAppSubmissionId(lead.contact)
  const result = await pool.query<{ date: string; id: string; time: string }>(
    `INSERT INTO public.enquiry (form, name, contact, state, submission_id)
     VALUES ($1, $2, $3, '-', $4)
     ON CONFLICT (submission_id) WHERE submission_id IS NOT NULL AND submission_id <> ''
     DO NOTHING
     RETURNING id::text, to_char(date, 'YYYY-MM-DD') AS date, to_char(time, 'HH24:MI:SS') AS time`,
    [WHATSAPP_LEAD_FORM, lead.name, lead.contact, submissionId],
  )
  const saved = result.rows[0]

  // Already a lead today (or a redelivered notification).
  if (!saved) return

  await sendWebsiteLead({
    area: '',
    branchId: '',
    branchName: '',
    city: '',
    contact: lead.contact,
    date: saved.date,
    form: WHATSAPP_LEAD_FORM,
    goldType: '',
    language: '',
    name: lead.name,
    serialNumber: saved.id,
    state: '',
    time: saved.time,
    timing: '',
    weight: '',
  })

  try {
    await appendEnquiryLeadToSheet({
      adgroupid: '',
      area: '',
      branchId: '',
      branchName: '',
      city: '',
      contact: lead.contact,
      date: saved.date,
      form: WHATSAPP_LEAD_FORM,
      gclid: '',
      goldType: '',
      keyword: '',
      language: '',
      name: lead.name,
      pageUrl: 'WhatsApp (AiSensy)',
      postId: '',
      postTitle: '',
      state: '',
      time: saved.time,
      timing: '',
      utmCampaign: '',
      utmSource: 'whatsapp',
      weight: '',
    })
  } catch (error) {
    console.error('WhatsApp lead could not be appended to Google Sheets.', error)
  }
}
