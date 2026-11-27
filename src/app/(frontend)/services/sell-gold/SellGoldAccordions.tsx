'use client'

import { ChevronDown } from 'lucide-react'
import { useState } from 'react'

type AccordionItem = {
  text: string
  title: string
}

export function SellGoldProcessAccordion({ steps }: { steps: AccordionItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="mt-8 max-w-2xl divide-y divide-neutral-300">
      {steps.map((step, index) => {
        const isOpen = openIndex === index
        const answerId = `sell-gold-process-${index}`

        return (
          <div key={step.title}>
            <button
              aria-controls={answerId}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-4 text-left text-sm font-extrabold text-[#303030]"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              type="button"
            >
              <span>{step.title}</span>
              <ChevronDown
                className={`h-4 w-4 shrink-0 transition ${isOpen ? 'rotate-180' : ''}`}
              />
            </button>
            <div className={isOpen ? 'block' : 'hidden'} id={answerId}>
              <p className="pb-4 text-sm leading-6 text-neutral-700">{step.text}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function SellGoldGuideAccordion({ sections }: { sections: AccordionItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {sections.map((section, index) => {
        const isOpen = openIndex === index
        const answerId = `sell-gold-guide-${index}`

        return (
          <div className="bg-[#ffc400]" key={section.title}>
            <button
              aria-controls={answerId}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-lg font-extrabold text-neutral-950"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              type="button"
            >
              <span>{section.title}</span>
              <span className="text-xl leading-none">{isOpen ? '-' : '+'}</span>
            </button>
            <div className={isOpen ? 'block' : 'hidden'} id={answerId}>
              <p className="border-t border-[#e2ab00] bg-[#fff8d8] px-5 py-4 text-sm leading-7 text-neutral-700">
                {section.text}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}
