import type { Metadata } from 'next'
import Image from 'next/image'
import type { ReactNode } from 'react'

import { StaticSeoScripts } from '@/components/StaticSeoScripts'
import { buildStaticSeoMetadata } from '@/lib/staticSeo'

const metadata: Metadata = {
  title: 'Founder’s Message | Attica Gold Company',
  description:
    'Read the founder’s message from Dr. Bommanahalli Babu, founder of Attica Gold Company, including the vision, mission, values, social responsibility, and future of Attica.',
}

export async function generateMetadata(): Promise<Metadata> {
  return buildStaticSeoMetadata('/founders-message', metadata)
}

export default function FoundersMessagePage() {
  return (
    <main className="bg-white font-sans text-[#1d2433]">
      <StaticSeoScripts path="/founders-message" />

      <section className="container py-16 md:py-20">
        <div className="grid items-start gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.16em] text-[#a80000]">
              Founder&apos;s Message
            </p>
            <h1 className="mt-3 text-4xl font-extrabold tracking-tight">
              It was never just about gold
            </h1>
            <p className="mt-5 text-lg text-neutral-800">Dr. Bommanahalli Babu</p>
            <div className="mt-7 h-px w-full bg-neutral-300" />
            <div className="mt-7 space-y-5 text-lg leading-9 text-neutral-800">
              <p>
                When I started Attica Gold Company, I was not simply looking at gold as a business.
              </p>
              <p>
                I was looking at a problem. I saw people walking into the gold-buying market at some
                of the most difficult moments of their lives- a medical emergency, a business
                setback, a child’s education, a financial commitment or simply the need to make ends
                meet.
              </p>
              <p>
                And yet, something so valuable to them was often being evaluated in an environment
                where trust was not always guaranteed.
              </p>
              <p>That stayed with me. Because in India, gold is never just gold.</p>
              <p>
                It is years of savings,
                <br />
                It is a mother’s jewellery,
                <br />
                A wedding memory,
                <br />
                A family’s security,
                <br />
                Sometimes, it is the last financial asset someone has. I believed that selling it
                should never mean compromising one’s dignity. That belief became Attica.
              </p>
            </div>
          </div>

          <Image
            alt="Dr. Bommanahalli Babu, Founder of Attica Gold Company"
            className="w-full rounded-xl object-cover shadow-sm"
            height={650}
            priority
            src="/images/about/attica-babu-founder.jpg"
            width={650}
          />
        </div>
      </section>

      <div className="container grid grid-cols-1 lg:grid-cols-2">
        <Band tone="muted">
          <h2>THE POWER OF TRUST</h2>
          <p>I have always believed that a business is ultimately built on one thing — trust.</p>
          <p>Processes can be replicated. Technology can be acquired. Branches can be opened.</p>
          <p>
            But trust has to be earned. That is why transparency is not a communication line at
            Attica. It is the way we operate. We believe customers deserve to understand how their
            gold is evaluated, what it is worth and why they are being offered a particular value.
          </p>
          <p>
            Our aim has always been simple to make the gold-selling experience transparent,
            professional and dignified. Because when someone places their gold in your hands, they
            are placing their trust in you first. And that trust is worth far more than the gold
            itself.
          </p>
        </Band>

        <Band>
          <h2>TRANSPARENCY IS OUR PROMISE</h2>
          <p>The gold-buying industry needed a more transparent way of doing things.</p>
          <p>We wanted customers to see the process rather than simply be told the outcome.</p>
          <p>
            At Attica, gold is evaluated in front of the customer using technology and professional
            processes. We focus on clarity in evaluation, pricing and payment, so that customers can
            make decisions with confidence.
          </p>
          <p>
            No unnecessary complexity. No ambiguity. Just a straightforward transaction built around
            transparency. For me, that is what responsible business should look like.
          </p>
        </Band>

        <Band tone="muted">
          <h2>TECHNOLOGY WITH A HUMAN TOUCH</h2>
          <p>
            Technology has transformed the way we evaluate gold. But technology, by itself, cannot
            build trust. People do. Our belief has always been to use technology to improve
            accuracy, speed and transparency while ensuring that the human being across the counter
            never gets lost in the process.
          </p>
          <p>
            Every customer comes with a different story. Every transaction has a different reason
            behind it.
          </p>
          <p>And while our systems must remain consistent, our approach must remain human.</p>
          <p>
            That balance of technology with empathy is something I consider fundamental to Attica.
          </p>
        </Band>

        <Band>
          <h2>FROM A BUSINESS TO A RESPONSIBILITY</h2>
          <p>
            As Attica grew, my understanding of responsibility grew with it. A company is not
            defined only by its branches, revenue or scale. It is defined by the lives it touches.
          </p>
          <p>
            Through Attica, we have created employment opportunities and careers for thousands of
            people. Many who joined us at the beginning of their careers have grown into leadership
            roles.
          </p>
          <p>
            That gives me immense pride. Because creating a successful business is one achievement.
          </p>
          <p>Creating opportunities for people to build successful lives is another.</p>
          <p>At Attica, we want to do both.</p>
        </Band>

        <section className="bg-[#a80000] py-16 text-white md:py-20">
          <div className="container">
            <h2 className="text-3xl font-extrabold">BUSINESS WITH A PURPOSE</h2>
            <div className="mt-5 space-y-4 text-lg leading-9 text-red-50">
              <p>
                I have never believed that business and social responsibility should exist in
                separate worlds.
              </p>
              <p>
                Through the Attica Foundation, we work across areas including education, healthcare,
                women empowerment, disaster relief and financial literacy. Because if business has
                the ability to create economic value, it also has the responsibility to create
                social value.
              </p>
              <p>
                For us, this is not a checkbox. It is part of the larger purpose behind why we
                exist.
              </p>
              <p>A stronger business should ultimately contribute to a stronger community.</p>
            </div>
          </div>
        </section>

        <div className="flex items-center justify-center bg-neutral-100 px-4 py-16 sm:px-6 md:py-20 lg:px-10">
          <Image
            alt="Dr. Bommanahalli Babu, founder of Attica Gold Company, seated in his office"
            className="h-auto max-h-[650px] w-auto max-w-full rounded-xl object-contain shadow-sm"
            height={2560}
            sizes="(min-width: 1024px) 50vw, 100vw"
            src="/images/about/attica-founder-vision.jpg"
            width={1707}
          />
        </div>

        <Band>
          <h2>WHAT WE STAND FOR?</h2>
          <p>There are three principles that have remained at the heart of Attica:</p>
          <h3>TRUST</h3>
          <p>Because every transaction begins with a customer placing their confidence in us.</p>
          <h3>TRANSPARENCY</h3>
          <p>Because people deserve clarity when making an important financial decision.</p>
          <h3>EMPOWERMENT</h3>
          <p>
            Because our role is not merely to buy gold, but to help people make informed decisions
            with confidence and dignity.
          </p>
        </Band>

        <Band tone="muted">
          <h2>LOOKING AHEAD</h2>
          <p>
            We have come a long way. But I believe Attica is still at the beginning of its journey.
          </p>
          <p>
            The future is about making gold evaluation more accessible, more technology-driven and
            even more transparent without losing the human connection that brought us here.
          </p>
          <p>
            We want to continue building a gold-buying ecosystem where customers know what to
            expect, employees have the opportunity to grow and communities can benefit from the
            scale of the organization we are building.
          </p>
          <p>Our ambition is not simply to become bigger.</p>
          <p>
            It is to become better for every customer, every employee and every community we touch.
          </p>
        </Band>

        <Band>
          <h2>A WORD OF GRATITUDE</h2>
          <p>
            To every customer who has trusted Attica with something as personal and valuable as
            their gold - thank you.
          </p>
          <p>
            To every employee who has carried the Attica name with honesty and commitment - thank
            you.
          </p>
          <p>
            And to every person who believed in this journey when it was still a small idea - thank
            you.
          </p>
          <p>
            Whatever Attica becomes tomorrow will always be built on the trust we earned yesterday.
          </p>
          <p>That is a responsibility I do not take lightly.</p>
        </Band>

        <Band tone="muted">
          <h2>THE GOLDEN PRINCIPLE</h2>
          <p>If there is one principle, I would want Attica to be remembered for, it is this:</p>
          <p>Do the right thing, even when nobody is watching.</p>
          <p>Because businesses may be built with capital. Brands may be built with marketing.</p>
          <p>But institutions are built with character. That is the Attica I envisioned.</p>
          <p>And that is the Attica I want us to keep building.</p>
        </Band>
      </div>
    </main>
  )
}

function Band({ children, tone = 'white' }: { children: ReactNode; tone?: 'muted' | 'white' }) {
  return (
    <section
      className={tone === 'muted' ? 'bg-neutral-100 py-16 md:py-20' : 'bg-white py-16 md:py-20'}
    >
      <div className="container">
        <div className="text-lg leading-9 text-neutral-800 [&_h2]:mb-4 [&_h2]:text-3xl [&_h2]:font-extrabold [&_h2]:tracking-tight [&_h2]:text-[#1d2433] [&_h3]:mb-2 [&_h3]:mt-7 [&_h3]:text-base [&_h3]:font-extrabold [&_h3]:text-[#1d2433] [&_p]:mt-4">
          {children}
        </div>
      </div>
    </section>
  )
}
