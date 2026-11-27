import { NextRequest } from 'next/server'
import { Pool } from 'pg'

import { appendBlogLeadToSheet, isBlogLeadForm } from '@/lib/blogLeadSheet'
import { appendEnquiryLeadToSheet } from '@/lib/enquiryLeadSheet'
import { sendWebsiteLead, shouldSendWebsiteLead } from '@/lib/websiteLeads'
import { getServerSideURL } from '@/utilities/getURL'
import { isSafeRelativePath, redirectToPath } from '@/utilities/redirectToPath'

export const dynamic = 'force-dynamic'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

const goldTypes = new Set(['Physical Gold', 'Release Gold'])
const states = new Set(['Karnataka', 'Tamilnadu', 'Telangana', 'Andhra Pradesh', 'Pondicherry'])
const timings = new Set(['Immediately', 'Within 30 Minutes', 'Within 1 Hour', 'Today', 'Tomorrow'])
const languages = new Set(['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu'])
const standardValuationForms = new Set([
  'About Us',
  'Blog Page',
  'Blog Valuation Form',
  'Branch',
  'Home Page',
  'Online Gold Rate',
  'Release Pledged Gold Page',
  'Service Page',
  'Sell Gold Page',
])
const allowedForms = new Set([...standardValuationForms, 'Ads Page', 'Contact Us', 'Landing Page'])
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
        timing TEXT,
        gclid TEXT,
        utm_source TEXT,
        utm_campaign TEXT,
        keyword TEXT,
        adgroupid TEXT,
        post_id INTEGER,
        submission_id TEXT,
        date DATE NOT NULL DEFAULT CURRENT_DATE,
        time TIME(0) NOT NULL DEFAULT CURRENT_TIME(0),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS city TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS area TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS language TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS timing TEXT;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS post_id INTEGER;
      ALTER TABLE public.enquiry ADD COLUMN IF NOT EXISTS submission_id TEXT;
      CREATE INDEX IF NOT EXISTS enquiry_post_id_idx ON public.enquiry (post_id);
      CREATE UNIQUE INDEX IF NOT EXISTS enquiry_submission_id_uidx
        ON public.enquiry (submission_id)
        WHERE submission_id IS NOT NULL AND submission_id <> '';
      ALTER TABLE public.enquiry ALTER COLUMN weight DROP NOT NULL;
      ALTER TABLE public.enquiry ALTER COLUMN gold_type DROP NOT NULL;
    `)

  return enquiryTablePromise
}

function formValue(formData: FormData, key: string) {
  return String(formData.get(key) || '')
    .normalize('NFKC')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function POST(request: NextRequest) {
  const formData = await request.formData()
  const name = formValue(formData, 'name')
  const submittedContact = formValue(formData, 'contact')
  const weight = formValue(formData, 'weight')
  const goldType = formValue(formData, 'goldType')
  const state = formValue(formData, 'state')
  const city = formValue(formData, 'city')
  const area = formValue(formData, 'area')
  const language = formValue(formData, 'language')
  const timing = formValue(formData, 'timing')
  const branchId = formValue(formData, 'branchId')
  const branchName = formValue(formData, 'branchName')
  const form = formValue(formData, 'form') || 'Contact Us'
  const isAdsPage = form === 'Ads Page'
  const isBranch = form === 'Branch'
  const isLandingPage = form === 'Landing Page'
  const isStandardValuationForm = standardValuationForms.has(form)
  const isContactUs = form === 'Contact Us'
  const contact =
    isLandingPage || isContactUs || isStandardValuationForm
      ? `+91${submittedContact}`
      : submittedContact
  const turnstileToken = String(formData.get('cf-turnstile-response') || '').trim()
  const privacyConsent = formData.get('privacyConsent') === 'on'
  const gclid = formValue(formData, 'gclid')
  const utmSource = formValue(formData, 'utm_source')
  const utmCampaign = formValue(formData, 'utm_campaign')
  const keyword = formValue(formData, 'keyword') || formValue(formData, 'utm_term')
  const adgroupid = formValue(formData, 'adgroupid')
  const submissionId = normalizeSubmissionId(formValue(formData, 'submissionId'))
  const postId = getNullablePostId(formValue(formData, 'postId'))
  const redirectTo = formValue(formData, 'redirectTo')
  const redirectPath = isSafeRelativePath(redirectTo) ? redirectTo : '/'
  const successRedirectTo = formValue(formData, 'successRedirectTo')
  const successRedirectPath =
    isSafeRelativePath(successRedirectTo)
      ? successRedirectTo
      : ''
  const numericWeight = Number(weight)
  const hasValidLandingWeight =
    /^\d+(?:\.\d+)?$/.test(weight) &&
    weight.length <= 10 &&
    Number.isFinite(numericWeight) &&
    numericWeight > 0
  const hasValidLandingText =
    name.length >= 2 &&
    name.length <= 100 &&
    city.length <= 100 &&
    area.length <= 150 &&
    !/\d/.test(name) &&
    !/\d/.test(city) &&
    !/\d/.test(area)
  const hasValidValuationText = name.length >= 2 && name.length <= 100 && !/\d/.test(name)
  const hasValidContactUsSubmission =
    hasValidValuationText && /^\d{10}$/.test(submittedContact) && hasValidLandingWeight

  if (
    !allowedForms.has(form) ||
    !name ||
    !submittedContact ||
    (!isBranch && !states.has(state)) ||
    (isBranch && !branchId) ||
    (isContactUs && (!privacyConsent || !hasValidContactUsSubmission)) ||
    (!isAdsPage && (!weight || !goldTypes.has(goldType))) ||
    (isLandingPage && (!city || !area || !hasValidLandingText)) ||
    (isLandingPage && !/^\d{10}$/.test(submittedContact)) ||
    (isLandingPage && !hasValidLandingWeight) ||
    (isLandingPage && !timings.has(timing)) ||
    (isLandingPage && !languages.has(language)) ||
    (isStandardValuationForm && !hasValidValuationText) ||
    (isStandardValuationForm && !/^\d{10}$/.test(submittedContact)) ||
    (isStandardValuationForm && !hasValidLandingWeight)
  ) {
    return redirectToPath(withContactStatus(redirectPath, 'invalid'))
  }

  // Contact Us always requires Turnstile. Every other lead form requires it once
  // TURNSTILE_ENFORCE_ALL_FORMS=true, which is switched on only after the live
  // forms are confirmed to send a token (see InvisibleTurnstile).
  const requiresTurnstile = isContactUs || process.env.TURNSTILE_ENFORCE_ALL_FORMS === 'true'

  if (requiresTurnstile && !(await verifyTurnstileToken(turnstileToken))) {
    return redirectToPath(withContactStatus(redirectPath, 'captcha'))
  }

  await ensureEnquiryTable()
  let resolvedArea = area
  let resolvedBranchName = branchName
  let resolvedCity = city
  let resolvedState = state

  if (isBranch) {
    const branchResult = await pool.query<{
      area: string
      branchName: string
      city: string
      state: string
    }>(
      `SELECT
         COALESCE(area, '') AS area,
         COALESCE(NULLIF(branch_name, ''), area, branch_id) AS "branchName",
         COALESCE(city, '') AS city,
         COALESCE(state, '') AS state
       FROM public.branches
       WHERE branch_id = $1 AND status = 1
       LIMIT 1`,
      [branchId],
    )
    const resolvedBranch = branchResult.rows[0]

    if (!resolvedBranch) {
      return redirectToPath(withContactStatus(redirectPath, 'invalid'))
    }

    resolvedArea = resolvedBranch.area
    resolvedBranchName = resolvedBranch.branchName
    resolvedCity = resolvedBranch.city
    resolvedState = resolvedBranch.state
  }

  const leadResult = await pool.query<{
    date: string
    id: string
    postSlug: string
    postTitle: string
    time: string
  }>(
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
       timing,
       gclid,
       utm_source,
       utm_campaign,
       keyword,
       adgroupid,
       post_id,
       submission_id
     )
     VALUES (NULLIF($1, ''), $2, $3, $4, NULLIF($5, ''), NULLIF($6, ''), $7, NULLIF($8, ''), NULLIF($9, ''), NULLIF($10, ''), NULLIF($11, ''), NULLIF($12, ''), NULLIF($13, ''), NULLIF($14, ''), NULLIF($15, ''), NULLIF($16, ''), $17, NULLIF($18, ''))
     ON CONFLICT (submission_id) WHERE submission_id IS NOT NULL AND submission_id <> ''
     DO NOTHING
     RETURNING id::text,
       to_char(date, 'YYYY-MM-DD') AS date,
       COALESCE((SELECT slug FROM public.posts WHERE id = $17), '') AS "postSlug",
       COALESCE((SELECT title FROM public.posts WHERE id = $17), '') AS "postTitle",
       to_char(time, 'HH24:MI:SS') AS time`,
    [
      branchId,
      form,
      name,
      contact,
      weight,
      goldType,
      resolvedState,
      resolvedCity,
      resolvedArea,
      language,
      timing,
      gclid,
      utmSource,
      utmCampaign,
      keyword,
      adgroupid,
      postId,
      submissionId,
    ],
  )
  const lead = leadResult.rows[0]

  if (lead && shouldSendWebsiteLead(form)) {
    await sendWebsiteLead({
      area: resolvedArea,
      branchId,
      branchName: resolvedBranchName,
      city: resolvedCity,
      contact,
      date: lead.date,
      form,
      goldType,
      language,
      name,
      serialNumber: lead.id,
      state: resolvedState,
      time: lead.time,
      timing,
      weight,
    })
  }

  if (lead) {
    try {
      const sheetEntry = {
        adgroupid,
        area: resolvedArea,
        branchId,
        branchName: resolvedBranchName,
        city: resolvedCity,
        contact,
        date: lead.date,
        form,
        gclid,
        goldType,
        keyword,
        language,
        name,
        pageUrl: getLeadPageUrl(getLeadSourceOrigin(request), redirectPath, lead.postSlug),
        postId: postId ? String(postId) : '',
        postTitle: lead.postTitle,
        state: resolvedState,
        time: lead.time,
        timing,
        utmCampaign,
        utmSource,
        weight,
      }

      await appendEnquiryLeadToSheet(sheetEntry)

      if (isBlogLeadForm(form)) {
        await appendBlogLeadToSheet(sheetEntry)
      }
    } catch (error) {
      console.error(`${form} enquiry could not be appended to Google Sheets.`, error)
    }
  }

  return redirectToPath(successRedirectPath || withContactStatus(redirectPath, 'success'))
}

async function verifyTurnstileToken(token: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim()

  if (!secret || !token || token.length > 2048) return false

  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      body: JSON.stringify({ response: token, secret }),
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      method: 'POST',
      signal: AbortSignal.timeout(8_000),
    })

    if (!response.ok) return false

    const result = (await response.json()) as { success?: boolean }
    return result.success === true
  } catch (error) {
    console.error('Cloudflare Turnstile verification failed.', error)
    return false
  }
}

function withContactStatus(location: string, status: 'captcha' | 'invalid' | 'success') {
  const [pathWithQuery, hash = ''] = location.split('#', 2)
  const queryIndex = pathWithQuery.indexOf('?')
  const pathname = queryIndex === -1 ? pathWithQuery : pathWithQuery.slice(0, queryIndex)
  const params = new URLSearchParams(queryIndex === -1 ? '' : pathWithQuery.slice(queryIndex + 1))
  params.set('contact', status)

  return `${pathname}?${params.toString()}${hash ? `#${hash}` : ''}`
}

function getNullablePostId(value: string) {
  if (!value || !/^\d+$/.test(value)) {
    return null
  }

  const postId = Number.parseInt(value, 10)
  return Number.isSafeInteger(postId) && postId > 0 ? postId : null
}

function normalizeSubmissionId(value: string) {
  return /^[a-zA-Z0-9_-]{8,120}$/.test(value) ? value : ''
}

export function getLeadPageUrl(origin: string, redirectPath: string, postSlug: string) {
  const path = postSlug ? `/blogs/${encodeURIComponent(postSlug)}` : redirectPath

  try {
    return new URL(path, origin).toString()
  } catch {
    return path
  }
}

export function getLeadSourceOrigin(request: NextRequest) {
  try {
    return getServerSideURL()
  } catch {
    const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
    const host = forwardedHost || request.headers.get('host')?.trim()
    const forwardedProtocol = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
    const protocol =
      forwardedProtocol === 'http' || forwardedProtocol === 'https' ? forwardedProtocol : 'https'

    if (host) {
      try {
        return new URL(`${protocol}://${host}`).origin
      } catch {
        // Fall through to the request origin when proxy headers are malformed.
      }
    }

    return request.nextUrl.origin
  }
}
