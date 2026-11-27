import type { Metadata } from 'next'
import Image from 'next/image'
import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { ValuationLeadForm } from '@/components/ValuationLeadForm'
import { FAQSectionsForPath } from '@/blocks/FAQ/Component'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'
import { getUserFormProfile } from '@/lib/userFormProfile'
import { BadgeCheck, Banknote, Landmark, Scale, ShieldCheck, Sparkles, Users } from 'lucide-react'

const principles = [
  {
    icon: ShieldCheck,
    title: 'Trust',
    text: 'Every transaction begins with trust. We work hard to protect it.',
  },
  {
    icon: Scale,
    title: 'Transparency',
    text: 'From evaluation to pricing to payment, we believe customers deserve clarity.',
  },
  {
    icon: Users,
    title: 'Empowerment',
    text: 'Information gives people confidence. We want customers and employees to have the knowledge and opportunity to make better financial decisions.',
  },
]

const services = [
  {
    icon: Banknote,
    title: 'Sell Gold for Cash',
    text: 'Bring your gold jewellery, coins, bars or ornaments to Attica for professional evaluation. Once you accept the valuation, payment is made immediately through the available payment options.',
  },
  {
    icon: Landmark,
    title: 'Release Your Pledged Gold',
    text: 'Our team assists customers through the process of settling the outstanding amount and releasing jewellery pledged with a bank, NBFC or other financial institution.',
  },
  {
    icon: BadgeCheck,
    title: 'Old Gold Buying',
    text: 'We evaluate old and unused gold professionally and transparently, regardless of its condition—including broken jewellery, damaged ornaments and outdated designs.',
  },
  {
    icon: Sparkles,
    title: 'Exchange Gold for Cash',
    text: 'Bring unused gold to Attica and exchange its value for immediate funds. Our professionals explain the valuation and help you complete the transaction quickly.',
  },
]

const impactItems = [
  {
    title: 'Education',
    text: 'We support school and college education for children and young people from low-income families.',
  },
  {
    title: 'Healthcare',
    text: 'We provide emergency medical assistance, health camps and support for people dealing with chronic illnesses.',
  },
  {
    title: 'Women Empowerment',
    text: 'Through vocational training and financial literacy, we work towards helping women become more independent and financially confident.',
  },
  {
    title: 'Disaster Relief',
    text: 'During floods, pandemics and other crises, we step in with relief materials, financial support and rehabilitation assistance.',
  },
  {
    title: 'Financial Literacy',
    text: 'We conduct programs focused on practical financial skills such as money management, saving and investment.',
  },
]

const valuationSteps = [
  {
    title: 'Bring Your Gold',
    text: 'Visit your nearest Attica branch with your gold and a valid government-issued ID.',
  },
  {
    title: 'Purity Testing',
    text: 'Our trained professionals use advanced German XRF technology to assess gold purity without melting or damaging the jewellery.',
  },
  {
    title: 'Weight & Value',
    text: 'Your gold is weighed using certified digital weighing equipment and its value is calculated using purity, weight and prevailing market rates.',
  },
  {
    title: 'You Decide',
    text: 'The valuation is explained to you before you make a decision. There is no pressure to accept.',
  },
  {
    title: 'Get Paid',
    text: 'Once you accept the offer, payment is made immediately through available cash, bank transfer or digital payment options.',
  },
]

const differences = [
  {
    title: 'Live Gold Market Rates',
    text: 'Our valuations are aligned with current market rates so customers have greater clarity on how their gold is being valued.',
  },
  {
    title: 'German XRF Technology',
    text: 'Our advanced XRF machines allow us to assess purity without melting or damaging jewellery.',
  },
  {
    title: 'Transparent Evaluation',
    text: 'Purity testing, weighing and valuation happen openly, so customers can understand how the final value is arrived at.',
  },
  {
    title: 'Instant Payment',
    text: 'Once the valuation is accepted, customers can receive payment immediately through the available payment modes.',
  },
  {
    title: 'Safe & Secure',
    text: 'Our branches provide a professional and secure environment for high-value transactions, supported by trained teams and security processes.',
  },
  {
    title: 'A Large Branch Network',
    text: 'With 200+ branches and an extensive network across South India, accessing an Attica branch is designed to be convenient for customers.',
  },
]

const faqs: Array<[string, string]> = [
  [
    'How can I tell if my gold is being sold at a fair price?',
    'Our experts test your gold using advanced purity testing technology and certified digital weighing machines. Its value is calculated using weight, purity, and the current gold market rate.',
  ],
  [
    'Do you buy gold from customers in other cities?',
    'Yes, Attica Gold Company serves customers across multiple cities in India. Our team can help connect you with the nearest branch or available service.',
  ],
  [
    'How can I release my pledged gold from another NBFC?',
    'Our team helps settle the outstanding loan with the financial institution so the pledged jewellery can be retrieved. After release, we evaluate its purity and weight and offer a payout based on current market rates.',
  ],
]

export const dynamic = 'force-dynamic'

export default async function AboutUsPage() {
  const userProfile = await getUserFormProfile()

  return (
    <main className="bg-white text-[#27211f]">
      <StaticSeoScripts path="/about-us" />
      <section className="bg-[#fffaf5] py-10 md:py-16">
        <div className="container">
          <div className="mb-7 max-w-3xl md:mb-10">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd7b20]">
              About Attica Gold Company
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-[1.05] tracking-[-0.035em] text-neutral-950 md:text-6xl">
              We&apos;re in the business of gold.{' '}
              <span className="text-[#a80e15]">
                But really, we&apos;re in the business of trust.
              </span>
            </h1>
          </div>

          <div className="grid overflow-hidden bg-[#f3e8dc] lg:grid-cols-[0.42fr_0.58fr]">
            <div className="relative min-h-[380px] bg-[#ead8c1] sm:min-h-[500px] lg:min-h-[640px]">
              <Image
                alt="Dr. Bommanahalli Babu, Founder of Attica Gold Company"
                className="object-cover object-top"
                fill
                priority
                sizes="(min-width: 1024px) 42vw, 100vw"
                src="/images/about/attica-founder-vision.jpg"
              />
            </div>

            <div className="relative flex flex-col justify-center px-6 py-9 text-neutral-900 sm:px-10 sm:py-12 lg:px-14 lg:py-16">
              <p className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-[#a80e15]">
                How it started
              </p>
              <h2 className="mt-4 text-xl font-medium leading-[1.55] tracking-[-0.015em] text-neutral-950 sm:text-2xl lg:text-[1.65rem]">
                Selling gold should not have to mean compromising on trust.
              </h2>
              <div className="mt-5 space-y-4 text-sm leading-7 text-neutral-600 sm:text-base">
                <p>
                  Our founder, Dr. Bommanahalli Babu, saw an industry where customers often had very
                  little visibility into how their gold was being evaluated or how its final value
                  was being determined.
                </p>
                <p>
                  He believed there had to be a better way—a way where customers could see the
                  evaluation happen in front of them, technology could make the process more
                  accurate, and pricing could be explained clearly.
                </p>
                <p>
                  Most importantly, a person selling their gold should walk away feeling respected.
                  That belief became Attica Gold Company. What started as a small endeavor has grown
                  into a large gold-buying network serving customers across India.
                </p>
              </div>
              <footer className="mt-8 border-l-2 border-[#a80e15] pl-4">
                <strong className="block text-lg text-neutral-950">Dr. Bommanahalli Babu</strong>
                <span className="mt-1 block text-sm text-neutral-500">
                  Founder, Attica Gold Company
                </span>
              </footer>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-2 bg-[#9f0d14] text-white lg:mt-14 lg:grid-cols-4">
            {[
              ['20+', 'Years of experience'],
              ['200+', 'Branches'],
              ['1.5 Crore+', 'Customers served'],
              ['5', 'States covered'],
            ].map(([value, label]) => (
              <div className="px-5 py-6 text-center sm:px-8" key={label}>
                <strong className="block text-2xl font-bold text-[#ffd675] md:text-3xl">
                  {value}
                </strong>
                <span className="mt-1 block text-xs text-red-100 sm:text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-14 md:py-20">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
            <div>
              <SectionHeading
                eyebrow="Who we are today"
                title="Gold has always meant something different in India"
              />
              <div className="mt-6 space-y-4 text-sm leading-7 text-neutral-600 md:text-base">
                <p>
                  It is an heirloom passed from one generation to another. A gift at a wedding.
                  Savings kept for a difficult day. A symbol of achievement. And sometimes, when
                  life demands it, a financial lifeline.
                </p>
                <p>
                  At Attica Gold Company, we understand that. That is why we never looked at gold
                  simply as a commodity to be bought and sold. We looked at the people behind it—the
                  families, the circumstances, the decisions, and the trust that a customer places
                  in us when they walk through our doors.
                </p>
                <p>
                  Attica was built to make that experience more transparent, more professional and
                  more respectful. Over the years, Attica has grown into one of India&apos;s
                  established gold-buying companies, with a strong presence across South India and a
                  growing network of branches.
                </p>
                <p>
                  But we don&apos;t see these numbers simply as milestones. Every number represents
                  a customer—someone who trusted us with their jewellery, needed access to money,
                  wanted to release pledged gold, or wanted a straightforward and transparent way to
                  understand the value of what they owned. That is the scale that matters to us.
                </p>
              </div>
            </div>

            <div className="bg-[#e5ad42] p-7 sm:p-9">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#761016]">
                Our mission
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight text-[#351707]">
                To make gold monetisation more trusted, transparent and accessible
              </h2>
              <p className="mt-4 text-sm leading-6 text-[#5b3519]">
                To restore trust and transparency to gold buying while helping people access genuine
                financial value when they need it. Everything we do comes back to three principles.
              </p>
              <div className="mt-7 grid gap-6">
                {principles.map(({ icon: Icon, text, title }) => (
                  <div className="flex gap-4" key={title}>
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-white text-[#9f0d14]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="font-bold text-[#351707]">{title}</h3>
                      <p className="mt-1 text-sm leading-6 text-[#5b3519]">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-14 grid gap-8 lg:grid-cols-[0.45fr_1.55fr] lg:gap-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#bd7b20]">
                What we do
              </p>
              <h2 className="mt-2 text-3xl font-bold leading-tight text-neutral-950">
                We help you unlock the value of your gold
              </h2>
              <p className="mt-4 text-sm leading-7 text-neutral-600">
                We help people turn their gold assets into financial value through a transparent,
                secure and professional process. Whether it is jewellery you no longer use, an old
                ornament, a broken piece of gold or jewellery pledged with a financial institution,
                our team is here to help you understand your options.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {services.map(({ icon: Icon, text, title }) => (
                <article className="flex gap-4 bg-[#fff7eb] p-5" key={title}>
                  <Icon className="mt-1 h-6 w-6 shrink-0 text-[#a80e15]" strokeWidth={1.7} />
                  <div>
                    <h3 className="font-bold text-neutral-950">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#fffaf5] py-14 md:py-20">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[0.65fr_1.35fr] lg:gap-16">
            <div>
              <SectionHeading eyebrow="How we value your gold" title="You can see the process" />
              <p className="mt-5 text-sm leading-7 text-neutral-600 md:text-base">
                We believe transparency starts with showing people exactly what is happening. Our
                evaluation process is designed to be clear from beginning to end.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {valuationSteps.map(({ text, title }, index) => (
                <article className="bg-white p-5" key={title}>
                  <span className="text-sm font-bold text-[#a80e15]">0{index + 1}</span>
                  <h3 className="mt-2 font-bold text-neutral-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-16">
            <SectionHeading
              eyebrow="The Attica difference"
              title="Technology you can see. Transparency you can trust."
            />
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {differences.map(({ text, title }) => (
                <article className="border border-[#eadfce] bg-white p-5" key={title}>
                  <h3 className="font-bold text-neutral-950">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{text}</p>
                </article>
              ))}
            </div>
          </div>

          <div className="mt-16 grid gap-8 bg-white p-7 sm:p-9 lg:grid-cols-2 lg:gap-14">
            <div>
              <SectionHeading
                eyebrow="Why trust matters to us"
                title="Selling gold is not an everyday decision"
              />
              <div className="mt-5 space-y-4 text-sm leading-7 text-neutral-600 md:text-base">
                <p>
                  You may have held on to that jewellery for years. You may have inherited it. You
                  may be selling it because you need money urgently.
                </p>
                <p>
                  Whatever your reason, we don&apos;t believe you should ever feel uncomfortable,
                  judged or confused about the process.
                </p>
              </div>
            </div>
            <div className="border-l-2 border-[#a80e15] pl-6">
              <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#bd7b20]">
                You should know
              </p>
              <p className="mt-4 text-2xl font-medium leading-relaxed text-neutral-950">
                What your gold is worth. How that value was calculated. What you are being offered.
                And then, you should be free to make your own decision.
              </p>
              <p className="mt-4 text-sm leading-7 text-neutral-600">
                That&apos;s what transparency means to us.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#8f0d13] py-14 text-white md:py-20">
        <div className="container">
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ffd675]">
                Attica Foundation
              </p>
              <h2 className="mt-3 text-4xl font-bold leading-tight">
                Beyond business. Into the community.
              </h2>
              <p className="mt-5 text-sm leading-7 text-red-100 md:text-base">
                We don&apos;t believe a company&apos;s responsibility ends with its customers.
                Through the Attica Foundation, we work on initiatives that support communities and
                create opportunities for people who need them most.
              </p>
            </div>

            <div className="grid gap-x-8 gap-y-7 sm:grid-cols-2">
              {impactItems.map(({ text, title }, index) => (
                <div className="flex gap-4" key={title}>
                  <span className="text-sm font-bold text-[#ffd675]">0{index + 1}</span>
                  <div>
                    <h3 className="font-bold text-white">{title}</h3>
                    <p className="mt-2 text-sm leading-6 text-red-100">{text}</p>
                  </div>
                </div>
              ))}
              <p className="text-sm leading-6 text-red-100 sm:col-span-2">
                We don&apos;t see this as a box to tick. We see it as part of the responsibility
                that comes with building a business in society.
              </p>
            </div>
          </div>

          <div className="mt-12 grid bg-[#e5ad42] text-[#351707] md:grid-cols-3">
            <div className="p-7 sm:p-9">
              <h3 className="text-xl font-bold">Employment and skills</h3>
              <p className="mt-3 text-sm leading-6 text-[#5b3519]">
                Many of our branch leaders began in customer service or gold evaluation roles. They
                learned, took responsibility, grew and moved into leadership. A growing company
                should create opportunities for its people to grow with it.
              </p>
            </div>
            <div className="p-7 sm:p-9">
              <h3 className="text-xl font-bold">Nation-building through business</h3>
              <p className="mt-3 text-sm leading-6 text-[#5b3519]">
                A successful business should create value beyond its balance sheet. It should create
                jobs, build skills, support communities, use technology responsibly and make
                everyday financial experiences more transparent.
              </p>
            </div>
            <div className="bg-[#f1c765] p-7 sm:p-9">
              <h3 className="text-xl font-bold">Looking ahead</h3>
              <p className="mt-3 text-sm leading-6 text-[#5b3519]">
                Growth is not simply about more branches or customers. We ask how we can serve
                better, simplify the process, make evaluation more transparent, create better
                careers and contribute more to our communities.
              </p>
            </div>
          </div>

          <div className="mt-12 grid gap-8 border-t border-red-300/40 pt-10 lg:grid-cols-2 lg:gap-16">
            <div>
              <h3 className="text-2xl font-bold">Our people are part of our story</h3>
              <p className="mt-4 text-sm leading-7 text-red-100 md:text-base">
                Attica&apos;s story isn&apos;t only about customers. It&apos;s also about the people
                who have built this organisation with us. We have created employment opportunities
                across our network, including for people from rural and lower-income communities. We
                want employment to become a career, and that is something we are genuinely proud of.
              </p>
            </div>
            <div>
              <h3 className="text-2xl font-bold">Technology should help people—not replace them</h3>
              <p className="mt-4 text-sm leading-7 text-red-100 md:text-base">
                Technology helps us improve accuracy, speed and transparency. But the person sitting
                across the counter still matters. A machine can test purity, but it cannot
                understand someone&apos;s situation. A system can calculate value, but it cannot
                replace empathy. That human connection will always remain an important part of
                Attica.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#fffaf5] py-14 md:py-20">
        <div className="container grid items-center gap-8 lg:grid-cols-[1fr_380px] lg:gap-16">
          <div>
            <SectionHeading eyebrow="Our promise" title="More than gold. Built on trust." />
            <div className="mt-5 max-w-2xl space-y-4 text-sm leading-7 text-neutral-600 md:text-base">
              <p>
                When you walk into an Attica branch, you should never feel like you are simply
                selling something. You should feel that you are making a financial decision with the
                right information in front of you. You should know what your gold is worth and
                understand how.
              </p>
              <p>
                Gold may be what brings you to Attica. But trust is what we hope you take away. For
                more than two decades, that trust has helped us grow from a small beginning into a
                growing network of branches and millions of customer interactions.
              </p>
              <p>
                Every new customer gives us the opportunity to earn that trust all over again. That
                is the Attica way.
              </p>
            </div>
            <p className="mt-4 text-sm font-bold uppercase tracking-[0.12em] text-[#bd7b20]">
              Rooted in India. Built on Trust.
            </p>
          </div>

          <div className="bg-white p-6" id="about-contact">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#bd7b20]">
              Talk to our team
            </p>
            <h2 className="mb-2 text-2xl font-bold text-neutral-950">Request a callback</h2>
            <ValuationLeadForm
              formName="About Us"
              redirectTo="/about-us#about-contact"
              userProfile={userProfile}
              variant="light"
            />
          </div>
        </div>
      </section>

      <FAQSectionsForPath
        path="/about-us"
        fallback={
          <section className="bg-[#f3f3f1] py-14 md:py-20">
            <div className="container">
              <SectionHeading center eyebrow="FAQs" title="Frequently asked questions" />
              <div className="mt-8 grid gap-3 md:grid-cols-2">
                {faqs.map(([question, answer]) => (
                  <details className="group bg-white px-5 py-4" key={question}>
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-neutral-950">
                      {question}
                      <span className="text-lg text-[#9f0d14] transition group-open:rotate-45">
                        +
                      </span>
                    </summary>
                    <p className="mt-3 text-sm leading-6 text-neutral-600">{answer}</p>
                  </details>
                ))}
              </div>
            </div>
          </section>
        }
      />
    </main>
  )
}

function SectionHeading({
  center = false,
  eyebrow,
  title,
}: {
  center?: boolean
  eyebrow: string
  title: string
}) {
  return (
    <div className={center ? 'text-center' : ''}>
      <p className="text-sm font-bold uppercase tracking-[0.12em] text-[#b40000]">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-extrabold leading-tight text-[#252837]">{title}</h2>
    </div>
  )
}

const fallbackMetadata: Metadata = {
  title: 'About Attica Gold Company | Founder Message, Mission & Services',
  description:
    'Learn about Attica Gold Company, founder Dr. Bommanahalli Babu, mission, values, services, social responsibility, and customer commitment.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/about-us', fallbackMetadata)
}
