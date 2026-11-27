import { Pool } from 'pg'

export type EnquiryRow = {
  id: number
  form: string
  branch_id: string
  branch_name: string
  city: string
  area: string
  state: string
  name: string
  contact: string
  weight: string
  gold_type: string
  language: string
  timing: string
  gclid: string
  utm_source: string
  utm_campaign: string
  keyword: string
  adgroupid: string
  post_id: string
  post_title: string
  date: string
  time: string
  created_at: string
}

export type EnquiryColumnKey = Exclude<keyof EnquiryRow, 'id'>

export type EnquiryColumn = {
  key: EnquiryColumnKey
  label: string
}

export type EnquirySummaryStats = {
  formCounts: {
    count: number
    label: string
  }[]
  totalForms: number
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

export const ALL_ENQUIRY_FORMS_VALUE = '__all__'

const formColumns: Record<string, EnquiryColumnKey[]> = {
  Branch: [
    'branch_id',
    'branch_name',
    'city',
    'area',
    'state',
    'name',
    'contact',
    'weight',
    'gold_type',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Contact Us': [
    'name',
    'contact',
    'weight',
    'gold_type',
    'state',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Home Page': [
    'name',
    'contact',
    'weight',
    'state',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'About Us': [
    'name',
    'contact',
    'weight',
    'state',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Service Page': [
    'name',
    'contact',
    'weight',
    'state',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Online Gold Rate': [
    'name',
    'contact',
    'weight',
    'state',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Ads Page': [
    'name',
    'contact',
    'state',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Landing Page': [
    'name',
    'contact',
    'weight',
    'gold_type',
    'state',
    'timing',
    'language',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'date',
    'time',
  ],
  'Blog Page': [
    'name',
    'contact',
    'weight',
    'gold_type',
    'state',
    'city',
    'area',
    'language',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'post_id',
    'post_title',
    'date',
    'time',
  ],
  'Blog Valuation Form': [
    'name',
    'contact',
    'weight',
    'gold_type',
    'state',
    'city',
    'area',
    'language',
    'gclid',
    'utm_source',
    'utm_campaign',
    'keyword',
    'adgroupid',
    'post_id',
    'post_title',
    'date',
    'time',
  ],
}

const columnLabels: Record<EnquiryColumnKey, string> = {
  form: 'Form',
  branch_id: 'Branch ID',
  branch_name: 'Branch Name',
  city: 'City',
  area: 'Area',
  state: 'State',
  name: 'Name',
  contact: 'Contact',
  weight: 'Weight',
  gold_type: 'Gold Type',
  language: 'Language',
  timing: 'Timing',
  gclid: 'GCLID',
  utm_source: 'UTM Source',
  utm_campaign: 'UTM Campaign',
  keyword: 'Keyword',
  adgroupid: 'Adgroup ID',
  post_id: 'Post ID',
  post_title: 'Post Title',
  date: 'Date',
  time: 'Time',
  created_at: 'Created At',
}

const defaultColumnKeys: EnquiryColumnKey[] = [
  'form',
  'name',
  'contact',
  'weight',
  'gold_type',
  'state',
  'city',
  'area',
  'language',
  'timing',
  'gclid',
  'utm_source',
  'utm_campaign',
  'keyword',
  'adgroupid',
  'date',
  'time',
]

const allFormColumnKeys: EnquiryColumnKey[] = [
  'form',
  'branch_id',
  'branch_name',
  'city',
  'area',
  'state',
  'name',
  'contact',
  'weight',
  'gold_type',
  'language',
  'timing',
  'gclid',
  'utm_source',
  'utm_campaign',
  'keyword',
  'adgroupid',
  'post_id',
  'post_title',
  'date',
  'time',
]

export async function ensureEnquiryColumns() {
  await pool.query(`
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
  `)
}

export async function getEnquiryFormOptions() {
  await ensureEnquiryColumns()

  const result = await pool.query<{ form: string }>(
    `SELECT DISTINCT trim(form) AS form
     FROM public.enquiry
     WHERE COALESCE(trim(form), '') <> ''
     ORDER BY trim(form) ASC`,
  )

  return result.rows.map((row) => row.form)
}

export async function getEnquirySummaryStats(
  selectedForm: string,
  fromDate: string,
  toDate: string,
  formOptions?: string[],
): Promise<EnquirySummaryStats> {
  await ensureEnquiryColumns()

  const formCountResult = await pool.query<{ count: string; form: string }>(
    `SELECT trim(form) AS form, COUNT(*)::text AS count
     FROM public.enquiry
     WHERE ($1 = $4 OR trim(form) = $1)
       AND ($2::date IS NULL OR enquiry.date >= $2::date)
       AND ($3::date IS NULL OR enquiry.date <= $3::date)
     GROUP BY trim(form)`,
    [selectedForm, fromDate || null, toDate || null, ALL_ENQUIRY_FORMS_VALUE],
  )

  const countsByForm = new Map(
    formCountResult.rows.map((row) => [row.form, Number.parseInt(row.count || '0', 10)]),
  )
  const forms =
    formOptions && formOptions.length > 0
      ? formOptions
      : Array.from(countsByForm.keys()).sort((first, second) => first.localeCompare(second))
  const totalForms = Array.from(countsByForm.values()).reduce((total, count) => total + count, 0)

  return {
    formCounts: forms.map((form) => ({
      count: countsByForm.get(form) || 0,
      label: form,
    })),
    totalForms,
  }
}

export async function getEnquiryRows(formName: string, fromDate: string, toDate: string) {
  await ensureEnquiryColumns()

  const result = await pool.query<EnquiryRow>(
    `SELECT
       enquiry.id,
       trim(enquiry.form) AS form,
       COALESCE(enquiry.branch_id, '') AS branch_id,
       COALESCE(branches.branch_name, '') AS branch_name,
       COALESCE(enquiry.city, branches.city, '') AS city,
       COALESCE(enquiry.area, branches.area, '') AS area,
       COALESCE(enquiry.state, branches.state, '') AS state,
       COALESCE(enquiry.name, '') AS name,
       COALESCE(enquiry.contact, '') AS contact,
       COALESCE(enquiry.weight, '') AS weight,
       COALESCE(enquiry.gold_type, '') AS gold_type,
       COALESCE(enquiry.language, '') AS language,
       COALESCE(enquiry.timing, '') AS timing,
       COALESCE(enquiry.gclid, '') AS gclid,
       COALESCE(enquiry.utm_source, '') AS utm_source,
       COALESCE(enquiry.utm_campaign, '') AS utm_campaign,
       COALESCE(enquiry.keyword, '') AS keyword,
       COALESCE(enquiry.adgroupid, '') AS adgroupid,
       COALESCE(enquiry.post_id::text, '') AS post_id,
       COALESCE(posts.title, '') AS post_title,
       to_char(enquiry.date, 'YYYY-MM-DD') AS date,
       to_char(enquiry.time, 'HH12:MI:SS AM') AS time,
       to_char(enquiry.created_at, 'YYYY-MM-DD HH24:MI:SS') AS created_at
     FROM public.enquiry
     LEFT JOIN public.branches ON branches.branch_id = enquiry.branch_id
     LEFT JOIN public.posts ON posts.id = enquiry.post_id
     WHERE ($1 = $4 OR trim(enquiry.form) = $1)
       AND ($2::date IS NULL OR enquiry.date >= $2::date)
       AND ($3::date IS NULL OR enquiry.date <= $3::date)
     ORDER BY enquiry.date DESC, enquiry.time DESC, enquiry.id DESC`,
    [formName, fromDate || null, toDate || null, ALL_ENQUIRY_FORMS_VALUE],
  )

  return result.rows
}

export async function deleteEnquiryRow(id: number) {
  await ensureEnquiryColumns()

  const result = await pool.query<{ id: number }>(
    'DELETE FROM public.enquiry WHERE id = $1 RETURNING id',
    [id],
  )

  return result.rows[0] || null
}

export function getEnquiryColumnsForForm(formName: string): EnquiryColumn[] {
  const keys =
    formName === ALL_ENQUIRY_FORMS_VALUE
      ? allFormColumnKeys
      : formColumns[formName] || defaultColumnKeys
  const keysWithForm: EnquiryColumnKey[] = keys.includes('form') ? keys : ['form', ...keys]
  const leadingKeys: EnquiryColumnKey[] = ['form', 'date', 'time']
  const orderedKeys = [
    ...leadingKeys.filter((key) => keysWithForm.includes(key)),
    ...keysWithForm.filter((key) => !leadingKeys.includes(key)),
  ]

  return orderedKeys.map((key) => ({
    key,
    label: columnLabels[key],
  }))
}

export function isValidEnquiryDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}
