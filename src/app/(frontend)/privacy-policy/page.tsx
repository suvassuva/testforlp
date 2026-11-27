import type { Metadata } from 'next'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

const metadata: Metadata = {
  title: 'Privacy Policy | Attica Gold Company',
  description:
    'Read the Attica Gold Company privacy policy for details about information collection, data usage, retention, security, rights, and contact information.',
}

const sections = [
  {
    title: '1. Information We Collect',
    body: 'We collect only limited personal information that you voluntarily provide through our Website.',
    subsections: [
      {
        title: '1.1 Personal Information',
        body: 'When you fill out a contact form or popup form on our Website, we may collect:',
        list: ['Name', 'Phone Number'],
      },
      {
        title: '1.2 Non-Personal Information',
        body: 'We may automatically collect certain non-identifiable information, including:',
        list: ['Browser type and version', 'Device type', 'IP address', 'Pages visited and usage data'],
        note: 'This information is used for analytical and improvement purposes only.',
      },
    ],
  },
  {
    title: '2. Purpose Of Data Collection',
    body: 'The information collected is used strictly for legitimate business purposes, including:',
    list: [
      'Responding to your inquiries',
      'Contacting you regarding your request',
      'Providing information about our services',
      'Improving website functionality and user experience',
    ],
    note: 'We do not use your information for unsolicited marketing or spam.',
  },
  {
    title: '3. Legal Basis For Processing',
    body: 'Where applicable, we process your personal information based on:',
    list: [
      'Your consent by submitting the form',
      'Our legitimate interest in responding to inquiries and improving services',
    ],
  },
  {
    title: '4. Data Sharing And Disclosure',
    body: 'We do not sell, rent, or trade your personal information.',
    note: 'We may disclose your information only in the following circumstances:',
    list: [
      'When required by applicable law or legal process',
      'To protect our legal rights or prevent fraud',
    ],
  },
  {
    title: '5. Data Retention',
    body: 'We retain your personal information only for as long as necessary to fulfill the purposes outlined in this Privacy Policy or as required by law.',
  },
  {
    title: '6. Data Security',
    body: 'We implement reasonable technical and organizational measures to protect your information from unauthorized access, disclosure, or misuse. However, no online platform can guarantee absolute security.',
  },
  {
    title: '7. Your Rights',
    body: 'You may have the right to:',
    list: [
      'Request access to your personal data',
      'Request correction of inaccurate information',
      'Request deletion of your data',
    ],
    note: 'To exercise these rights, please contact us using the details below.',
  },
  {
    title: '8. Third-Party Links',
    body: 'The Website may contain links to third-party websites. We are not responsible for the privacy practices or content of such websites.',
  },
  {
    title: '9. Children’s Privacy',
    body: 'This Website is not intended for individuals under the age of 13. We do not knowingly collect personal data from children.',
  },
  {
    title: '10. Changes To This Privacy Policy',
    body: 'We reserve the right to update or modify this Privacy Policy at any time. Updates will be posted on this page with a revised date.',
  },
  {
    title: '11. Contact Information',
    body: 'If you have any questions regarding this Privacy Policy, you may contact us at:',
    list: ['Email: enquiry@atticagoldcompany.com', 'Phone: +91 8880 300 300'],
  },
  {
    title: '12. Consent',
    body: 'By using this Website and submitting your information, you acknowledge and agree to this Privacy Policy.',
  },
]

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/privacy-policy', metadata)
}

export default function PrivacyPolicyPage() {
  return (
    <main className="bg-white text-[#1d2433]">
      <StaticSeoScripts path="/privacy-policy" />

      <article className="container max-w-5xl py-16 md:py-20">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">Privacy Policy</h1>
        <div className="mt-3 max-w-4xl space-y-6 text-base leading-7 text-neutral-600">
          <p>
            Attica Gold Company respects your privacy and is committed to protecting your personal
            information. When you use our website (atticagoldcompany.com) or provide your contact
            details, we may collect information such as your name, mobile number, email address, and
            service-related details to provide gold buying services, respond to inquiries, and send
            important updates. By sharing your contact information and opting in, you consent to
            receive communications from us via RCS, SMS, WhatsApp, email, phone calls, or other
            electronic communication channels for purposes including appointment confirmations,
            reminders, service updates, and important notifications. You may opt out of promotional
            or non-essential communications at any time by replying “STOP” to messages or contacting
            us directly. We do not sell or rent your personal information and only share data with
            authorized service providers as necessary to deliver our services or comply with legal
            requirements. We implement reasonable administrative and technical safeguards to protect
            your information and retain it only for as long as required for operational,
            service-related, or legal purposes.
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{section.title}</h2>
              <PolicyText section={section} />
            </section>
          ))}
        </div>
      </article>
    </main>
  )
}

type PolicySection = {
  title: string
  body: string
  list?: string[]
  note?: string
  subsections?: Array<{
    title: string
    body: string
    list?: string[]
    note?: string
  }>
}

function PolicyText({ section }: { section: PolicySection }) {
  return (
    <div className="mt-2 max-w-4xl text-base leading-7 text-neutral-600">
      <p>{section.body}</p>
      {section.note ? <p className="mt-5">{section.note}</p> : null}
      {section.list ? <PolicyList items={section.list} /> : null}
      {section.subsections?.map((subsection) => (
        <div className="mt-7" key={subsection.title}>
          <h3 className="text-xl font-extrabold text-[#1d2433]">{subsection.title}</h3>
          <p>{subsection.body}</p>
          {subsection.list ? <PolicyList items={subsection.list} /> : null}
          {subsection.note ? <p className="mt-5">{subsection.note}</p> : null}
        </div>
      ))}
    </div>
  )
}

function PolicyList({ items }: { items: string[] }) {
  return (
    <ul className="mt-5 list-disc space-y-1 pl-8">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  )
}
