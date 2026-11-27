import { NextRequest } from 'next/server'
import { Pool } from 'pg'

import { sendWebsiteLead } from '@/lib/websiteLeads'
import { isSafeRelativePath, redirectToPath } from '@/utilities/redirectToPath'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const goldTypes = new Set(['Physical Gold', 'Release Gold'])
let enquiryTablePromise: Promise<unknown> | null = null

function ensureEnquiryTable() {
  enquiryTablePromise =
    enquiryTablePromise ||
    pool.query(`
      CREATE TABLE IF NOT EXISTS public.enquiry (
        id BIGSERIAL PRIMARY KEY,
        branch_id TEXT,
        form TEXT NOT NULL,
        name TEXT NOT NULL,
        contact TEXT NOT NULL,
        weight TEXT,
        gold_type TEXT,
        state TEXT NOT NULL,
        city TEXT,
        area TEXT,
        language TEXT,
        gclid TEXT,
        utm_source TEXT,
        utm_campaign TEXT,
        keyword TEXT,
        adgroupid TEXT,
        submission_id TEXT,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        time TIME(0) NOT NULL DEFAULT CURRENT_TIME(0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS city TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS area TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS language TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS submission_id TEXT;
      CREATE UNIQUE INDEX IF NOT EXISTS enquiry_submission_id_uidx
        ON public.enquiry (submission_id)
        WHERE submission_id IS NOT NULL AND submission_id <> '';
      ALTER TABLE public.enquiry ALTER COLUMN weight DROP NOT NULL;
      ALTER TABLE public.enquiry ALTER COLUMN gold_type DROP NOT NULL;
    `)

  return enquiryTablePromise
}

function formValue(formData: FormData, key: string) {
  return String(formData.get(key) || '').trim()
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const branchId = formValue(formData, 'branchId')
  const branchName = formValue(formData, 'branchName')
  const name = formValue(formData, 'name')
  const contact = formValue(formData, 'contact')
  const weight = formValue(formData, 'weight')
  const goldType = formValue(formData, 'goldType')
  const state = formValue(formData, 'state')
  const city = formValue(formData, 'city')
  const area = formValue(formData, 'area')
  const language = formValue(formData, 'language')
  const form = formValue(formData, 'form') || 'Branch'
  const gclid = formValue(formData, 'gclid')
  const utmSource = formValue(formData, 'utm_source')
  const utmCampaign = formValue(formData, 'utm_campaign')
  const keyword = formValue(formData, 'keyword') || formValue(formData, 'utm_term')
  const adgroupid = formValue(formData, 'adgroupid')
  const submissionId = normalizeSubmissionId(formValue(formData, 'submissionId'))
  const redirectTo = formValue(formData, 'redirectTo')
  const redirectPath = isSafeRelativePath(redirectTo) ? redirectTo : '/'

  if (
    !branchId ||
    !form ||
    !name ||
    !contact ||
    !weight ||
    !goldTypes.has(goldType) ||
    !state
  ) {
    return redirectToPath(withContactStatus(redirectPath, 'invalid'))
  }

  await ensureEnquiryTable()
  const leadResult = await pool.query<{ date: string; id: string; time: string }>(
    `INSERT INTO public.enquiry (
       branch_id,
       form,
       name,
       contact,
       weight,
       gold_type,
       state,
       city,
       area,
       language,
       gclid,
       utm_source,
       utm_campaign,
       keyword,
       adgroupid,
       submission_id
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, NULLIF($8, ''), NULLIF($9, ''), NULLIF($10, ''), NULLIF($11, ''), NULLIF($12, ''), NULLIF($13, ''), NULLIF($14, ''), NULLIF($15, ''), NULLIF($16, ''))
     ON CONFLICT (submission_id) WHERE submission_id IS NOT NULL AND submission_id <> ''
     DO NOTHING
     RETURNING id::text, to_char(date, 'YYYY-MM-DD') AS date, to_char(time, 'HH24:MI:SS') AS time`,
    [
      branchId,
      form,
      name,
      contact,
      weight,
      goldType,
      state,
      city,
      area,
      language,
      gclid,
      utmSource,
      utmCampaign,
      keyword,
      adgroupid,
      submissionId,
    ],
  )
  const lead = leadResult.rows[0]

  if (lead) {
    await sendWebsiteLead({
      area,
      branchId,
      branchName,
      city,
      contact,
      date: lead.date,
      form,
      goldType,
      language,
      name,
      serialNumber: lead.id,
      state,
      time: lead.time,
      timing: '',
      weight,
    })
  }

  return redirectToPath(withContactStatus(redirectPath, 'success'))
}

function withContactStatus(location: string, status: 'invalid' | 'success') {
  const [pathWithQuery, hash = ''] = location.split('#', 2)
  const queryIndex = pathWithQuery.indexOf('?')
  const pathname = queryIndex === -1 ? pathWithQuery : pathWithQuery.slice(0, queryIndex)
  const params = new URLSearchParams(queryIndex === -1 ? '' : pathWithQuery.slice(queryIndex + 1))
  params.set('contact', status)

  return `${pathname}?${params.toString()}${hash ? `#${hash}` : ''}`
}

function normalizeSubmissionId(value: string) {
  return /^[a-zA-Z0-9_-]{8,120}$/.test(value) ? value : ''
}
