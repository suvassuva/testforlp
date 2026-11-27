import type { Metadata } from 'next'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

const metadata: Metadata = {
  title: 'Terms And Conditions | Attica Gold Company',
  description:
    'Read the Attica Gold Company terms and conditions for website eligibility, use, user information, intellectual property, liability, and governing law.',
}

const sections = [
  {
    title: '1. Eligibility',
    body: 'By using this Website, you represent and warrant that:',
    list: [
      'You are at least 18 years of age or accessing under supervision',
      'You have the legal capacity to enter into this agreement',
      'You will comply with all applicable laws and regulations',
    ],
  },
  {
    title: '2. Use Of Website',
    body: 'You agree to use the Website strictly for lawful purposes. You shall not:',
    list: [
      'Use the Website in any way that violates applicable laws or regulations',
      'Attempt to gain unauthorized access to the Website or its servers',
      'Interfere with or disrupt the Website’s functionality or security',
      'Copy, reproduce, or exploit any part of the Website without permission',
    ],
    note: 'We reserve the right to suspend or terminate access if misuse is detected.',
  },
  {
    title: '3. User Information',
    body: 'When you submit information through our contact form or popup form, including your name and phone number, you agree that:',
    list: [
      'The information provided is accurate and complete',
      'You are voluntarily providing such information',
      'We may contact you in response to your inquiry or request',
    ],
    note: 'We handle your data in accordance with our Privacy Policy.',
  },
  {
    title: '4. Intellectual Property Rights',
    body: 'All content available on the Website, including but not limited to:',
    list: ['Text, content, and materials', 'Logos, graphics, and design', 'Layout and structure'],
    note: 'are the exclusive property of Attica Gold Company, unless otherwise stated, and are protected by applicable intellectual property laws. Unauthorized use, reproduction, or distribution is strictly prohibited.',
  },
  {
    title: '5. Disclaimer Of Warranties',
    body: 'The Website and its content are provided on an “as is” and “as available” basis.',
    note: 'We make no warranties or representations, express or implied, regarding:',
    list: [
      'Accuracy, completeness, or reliability of content',
      'Availability or uninterrupted access',
      'Freedom from errors, viruses, or harmful components',
    ],
    closing: 'Your use of the Website is at your own risk.',
  },
  {
    title: '6. Limitation Of Liability',
    body: 'To the fullest extent permitted by applicable law, Attica Gold Company shall not be liable for any:',
    list: [
      'Direct, indirect, incidental, or consequential damages',
      'Loss of data, revenue, or business opportunities',
      'Damages resulting from use or inability to use the Website',
    ],
  },
  {
    title: '7. Third-Party Links',
    body: 'The Website may contain links to external websites or services. These links are provided for convenience only. We do not endorse or assume responsibility for the content, policies, or practices of third-party websites.',
  },
  {
    title: '8. Indemnification',
    body: 'You agree to indemnify and hold harmless Attica Gold Company, its owners, employees, and affiliates from any claims, liabilities, damages, or expenses arising from:',
    list: [
      'Your use of the Website',
      'Your violation of these Terms',
      'Your infringement of any rights of a third party',
    ],
  },
  {
    title: '9. Termination',
    body: 'We reserve the right, at our sole discretion, to terminate or restrict your access to the Website at any time, without notice, for any reason, including violation of these Terms.',
  },
  {
    title: '10. Modifications To Terms',
    body: 'We reserve the right to update or revise these Terms at any time. Changes will be effective immediately upon posting on this page. Continued use of the Website constitutes acceptance of the revised Terms.',
  },
  {
    title: '11. Governing Law And Jurisdiction',
    body: 'These Terms shall be governed by and construed in accordance with the laws of Karnataka. Any disputes arising shall be subject to the exclusive jurisdiction of the competent courts of that region.',
  },
]

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/terms-and-conditions', metadata)
}

export default function TermsAndConditionsPage() {
  return (
    <main className="bg-white text-[#1d2433]">
      <StaticSeoScripts path="/terms-and-conditions" />

      <article className="container max-w-5xl py-16 md:py-20">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">
          Terms And Conditions
        </h1>
        <div className="mt-3 max-w-4xl space-y-6 text-base leading-7 text-neutral-600">
          <p>
            By accessing and using atticagoldcompany.com, you agree to comply with these terms. The
            information provided on this website is for general and gold-service-related purposes
            only and should not be considered financial or legal advice. By submitting your contact
            details, you consent to receive communications from Attica Gold Company via RCS, SMS,
            WhatsApp, email, phone calls, or other electronic channels for appointments, updates,
            and service-related notifications. You may opt out of non-essential communications at any
            time. Users agree not to misuse the website or attempt unauthorized access. Attica Gold
            Company reserves the right to update these terms at any time without prior notice.
            Continued use of the website indicates acceptance of the updated terms.
          </p>
        </div>

        <div className="mt-10 space-y-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">{section.title}</h2>
              <div className="mt-2 max-w-4xl text-base leading-7 text-neutral-600">
                <p>{section.body}</p>
                {section.note ? <p className="mt-5">{section.note}</p> : null}
                {section.list ? (
                  <ul className="mt-5 list-disc space-y-1 pl-8">
                    {section.list.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                ) : null}
                {section.closing ? <p className="mt-5">{section.closing}</p> : null}
              </div>
            </section>
          ))}
        </div>
      </article>
    </main>
  )
}
