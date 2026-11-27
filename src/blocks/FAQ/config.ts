import type { Block } from 'payload'

export const FAQ: Block = {
  slug: 'faq',
  interfaceName: 'FAQBlock',
  labels: {
    singular: 'FAQ set',
    plural: 'FAQ sets',
  },
  fields: [
    {
      name: 'faqSet',
      type: 'relationship',
      relationTo: 'faq-sets',
      required: true,
    },
  ],
}
