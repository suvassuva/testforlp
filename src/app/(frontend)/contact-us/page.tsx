import type { Metadata } from 'next'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { FormCaptchaConsent } from '@/components/FormCaptchaConsent'
import { SubmitOnceButton } from '@/components/SubmitOnceButton'
import { ToastMessageOnLoad } from '@/components/ToastMessageOnLoad'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { getUserFormProfile } from '@/lib/userFormProfile'
import { AISENSY_WHATSAPP_URL } from '@/lib/whatsapp'
import type React from 'react'

import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { Pool } from 'pg'
import { ActiveBranchesMap, type BranchMapLocation } from './ActiveBranchesMap'
import { ContactUsFields } from './ContactUsFields'

const contactAddress =
  '11/4, Ground Floor, Next to Sanjevani Press, Suvarna Bhavan, Queens Road, Bengaluru, Karnataka 560052'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
})

type SearchParams = Promise<{
  adgroupid?: string
  contact?: string
  gclid?: string
  keyword?: string
  utm_campaign?: string
  utm_source?: string
  utm_term?: string
}>

const fallbackMetadata: Metadata = {
  title: 'Contact Us | Attica Gold Company',
  description: 'Contact Attica Gold Company for gold selling support and branch assistance.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/contact-us', fallbackMetadata)
}

export default async function ContactUsPage({ searchParams }: { searchParams: SearchParams }) {
  const [resolvedSearchParams, userProfile, activeBranches] = await Promise.all([
    searchParams,
    getUserFormProfile(),
    getActiveBranchLocations(),
  ])
  const {
    adgroupid = '',
    contact = '',
    gclid = '',
    keyword = '',
    utm_campaign = '',
    utm_source = '',
    utm_term = '',
  } = resolvedSearchParams
  const alert = getContactAlert(contact)

  return (
    <main className="bg-[#b40000] text-white">
      <StaticSeoScripts path="/contact-us" />
      <section className="container pt-28 pb-16">
        <h1 className="text-center text-4xl font-extrabold md:text-5xl">Contact Us</h1>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <ContactCard icon={Phone} text="+91 8880 300 300" />
          <ContactCard icon={Mail} text="enquiry@atticagoldcompany.com" />
          <ContactCard icon={MapPin} text={contactAddress} />
          <ContactCard icon={Clock} text="Mon - Sun : 9:30am - 7:00pm" />
        </div>

        <div className="mt-16 grid items-center gap-8 lg:grid-cols-[120px_minmax(320px,520px)_1fr]">
          <div className="hidden rounded bg-white px-5 py-8 text-[#b40000] shadow-xl lg:flex lg:flex-col lg:items-center lg:gap-6">
            <SocialIconLink href="https://www.facebook.com/AtticaGoldCompany/" label="Facebook">
              <FacebookIcon />
            </SocialIconLink>
            <SocialIconLink
              href="https://www.instagram.com/atticagoldcompany.india"
              label="Instagram"
            >
              <InstagramIcon />
            </SocialIconLink>
            <SocialIconLink href="https://www.youtube.com/@attica.goldcompany" label="YouTube">
              <YouTubeIcon />
            </SocialIconLink>
            <SocialIconLink href={AISENSY_WHATSAPP_URL} label="WhatsApp">
              <WhatsAppIcon />
            </SocialIconLink>
          </div>

          <section
            className="scroll-mt-24 rounded bg-white p-7 text-[#172033] shadow-xl md:p-10"
            id="contact-form"
          >
            <h2 className="text-center text-3xl font-extrabold">Contact Us</h2>
            <p className="mt-3 text-center text-sm font-semibold text-neutral-600">
              Fill out the form below. Our team will contact you soon.
            </p>

            <form action="/api/contacts" className="mx-auto mt-6 grid max-w-sm gap-3" method="post">
              <input name="form" type="hidden" value="Contact Us" />
              <input name="redirectTo" type="hidden" value="/contact-us#contact-form" />
              <input name="gclid" type="hidden" value={gclid} />
              <input name="utm_source" type="hidden" value={utm_source} />
              <input name="utm_campaign" type="hidden" value={utm_campaign} />
              <input name="keyword" type="hidden" value={keyword || utm_term} />
              <input name="adgroupid" type="hidden" value={adgroupid} />
              {contact === 'success' ? (
                <ToastMessageOnLoad description={successContactMessage} />
              ) : null}
              {alert && contact !== 'success' ? (
                <div
                  className={`rounded border px-3 py-2 text-sm font-semibold ${alert.className}`}
                  role="alert"
                >
                  {alert.message}
                </div>
              ) : null}
              <ContactUsFields defaultName={userProfile?.name} defaultPhone={userProfile?.phone} />
              <select
                className="h-11 rounded border border-neutral-300 px-4 text-sm text-neutral-500 outline-none transition focus:border-[#b40000] focus:ring-2 focus:ring-[#b40000]/15"
                defaultValue=""
                name="goldType"
                required
              >
                <option disabled value="">
                  Type of Gold
                </option>
                <option value="Physical Gold">Physical Gold</option>
                <option value="Release Gold">Release Gold</option>
              </select>
              <select
                className="h-11 rounded border border-neutral-300 px-4 text-sm text-neutral-500 outline-none transition focus:border-[#b40000] focus:ring-2 focus:ring-[#b40000]/15"
                defaultValue=""
                name="state"
                required
              >
                <option disabled value="">
                  Select State
                </option>
                <option value="Karnataka">Karnataka</option>
                <option value="Tamilnadu">Tamilnadu</option>
                <option value="Telangana">Telangana</option>
                <option value="Andhra Pradesh">Andhra Pradesh</option>
                <option value="Pondicherry">Pondicherry</option>
              </select>
              <FormCaptchaConsent />
              <SubmitOnceButton className="h-11 rounded-full bg-[#b40000] px-5 text-sm font-extrabold text-white transition hover:bg-[#8f0000]">
                Submit
              </SubmitOnceButton>
            </form>
          </section>

          <div className="lg:col-span-1">
            <ActiveBranchesMap branches={activeBranches} />
          </div>
        </div>
      </section>
    </main>
  )
}

function ContactCard({ icon: Icon, text }: { icon: typeof Phone; text: string }) {
  return (
    <div className="flex min-h-20 items-center gap-4 rounded-lg border border-white/25 px-6 py-5">
      <Icon className="h-6 w-6 shrink-0 text-[#ffc400]" />
      <p className="text-base font-extrabold leading-6">{text}</p>
    </div>
  )
}

async function getActiveBranchLocations(): Promise<BranchMapLocation[]> {
  const result = await pool.query<{
    address: string
    branch_id: string
    latitude: string
    longitude: string
    map_url: string
    name: string
    city: string
    area: string
    branch_name: string
    state: string
  }>(
    `SELECT
       branch_id,
       COALESCE(branch_name, '') AS branch_name,
       COALESCE(area, '') AS area,
       COALESCE(NULLIF(branch_name, ''), area, branch_id) AS name,
       CONCAT_WS(', ', NULLIF(addressline, ''), NULLIF(area, ''), NULLIF(city, ''), NULLIF(state, ''), NULLIF(pincode, '')) AS address,
       COALESCE(city, '') AS city,
       COALESCE(state, '') AS state,
       latitude,
       longitude,
       COALESCE(url, '') AS map_url
     FROM public.branches
     WHERE status = 1
       AND latitude IS NOT NULL
       AND latitude <> ''
       AND longitude IS NOT NULL
       AND longitude <> ''
     ORDER BY branch_id ASC`,
  )

  return result.rows
    .map((branch) => ({
      address: branch.address,
      branchId: branch.branch_id,
      city: branch.city,
      href: getBranchHref({
        area: branch.area,
        branchName: branch.branch_name,
        state: branch.state,
      }),
      latitude: Number(branch.latitude),
      longitude: Number(branch.longitude),
      mapUrl: branch.map_url,
      name: branch.name,
      state: branch.state,
    }))
    .filter((branch) => Number.isFinite(branch.latitude) && Number.isFinite(branch.longitude))
}

function getBranchHref({
  area,
  branchName,
  state,
}: {
  area: string
  branchName: string
  state: string
}) {
  return `/branches/${slugify(state)}/best-gold-buyers-in-${slugify(branchName || area)}`
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function SocialIconLink({
  children,
  href,
  label,
}: {
  children: React.ReactNode
  href: string
  label: string
}) {
  return (
    <a
      aria-label={label}
      className="flex h-9 w-9 items-center justify-center rounded-full text-[#b40000] transition hover:bg-[#fff2f2]"
      href={href}
      rel="noreferrer"
      target="_blank"
      title={label}
    >
      {children}
    </a>
  )
}

function FacebookIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <path
        d="M13.5 22v-8h2.7l.4-3.1h-3.1V8.9c0-.9.3-1.5 1.6-1.5h1.7V4.6c-.3 0-1.4-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.3V14h2.8v8z"
        fill="currentColor"
      />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <path
        d="M7.8 2h8.4A5.8 5.8 0 0 1 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8A5.8 5.8 0 0 1 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8A3.6 3.6 0 0 0 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6A3.6 3.6 0 0 0 16.4 4zm9.7 1.5a1.2 1.2 0 1 1 0 2.4 1.2 1.2 0 0 1 0-2.4M12 7.3a4.7 4.7 0 1 1 0 9.4 4.7 4.7 0 0 1 0-9.4m0 2a2.7 2.7 0 1 0 0 5.4 2.7 2.7 0 0 0 0-5.4"
        fill="currentColor"
      />
    </svg>
  )
}

function YouTubeIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <path
        d="M21.6 7.2s-.2-1.5-.8-2.1c-.8-.8-1.7-.8-2.1-.9C15.8 4 12 4 12 4s-3.8 0-6.7.2c-.4.1-1.3.1-2.1.9-.6.6-.8 2.1-.8 2.1S2 9 2 10.8v1.7c0 1.8.4 3.6.4 3.6s.2 1.5.8 2.1c.8.8 1.9.8 2.4.9 1.7.2 6.4.2 6.4.2s3.8 0 6.7-.3c.4 0 1.3-.1 2.1-.9.6-.6.8-2.1.8-2.1s.4-1.8.4-3.6v-1.7c0-1.8-.4-3.6-.4-3.6M10 14.8V8.6l5.8 3.1z"
        fill="currentColor"
      />
    </svg>
  )
}

function WhatsAppIcon() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 24 24">
      <path
        d="M12 2a9.8 9.8 0 0 0-8.5 14.7L2.3 22l5.4-1.2A9.8 9.8 0 1 0 12 2m0 18a8 8 0 0 1-4.1-1.1l-.3-.2-3.2.7.7-3.1-.2-.3A8 8 0 1 1 12 20m4.4-6c-.2-.1-1.4-.7-1.6-.8s-.4-.1-.5.1-.6.8-.8 1-.3.2-.5.1a6.4 6.4 0 0 1-1.9-1.2 7.1 7.1 0 0 1-1.3-1.6c-.1-.2 0-.4.1-.5l.4-.5.2-.4a.5.5 0 0 0 0-.5c-.1-.1-.5-1.3-.7-1.8s-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.6 2.6 0 0 0-.8 1.9 4.5 4.5 0 0 0 .9 2.4 10.1 10.1 0 0 0 3.9 3.5 13 13 0 0 0 1.3.5 3.1 3.1 0 0 0 1.4.1 2.3 2.3 0 0 0 1.5-1.1 1.9 1.9 0 0 0 .1-1.1c-.1-.1-.2-.1-.4-.2"
        fill="currentColor"
      />
    </svg>
  )
}

function getContactAlert(status: string): { className: string; message: string } | null {
  if (status === 'captcha') {
    return {
      className: 'border-yellow-200 bg-yellow-50 text-yellow-900',
      message: 'Human verification failed or expired. Please verify again and resubmit the form.',
    }
  }

  if (status === 'invalid') {
    return {
      className: 'border-yellow-200 bg-yellow-50 text-yellow-900',
      message: 'Please fill all required fields and select the type of gold and state.',
    }
  }

  return null
}

const successContactMessage = 'Thank you. Your request has been submitted successfully.'
