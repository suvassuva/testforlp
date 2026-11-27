import type { Block } from 'payload'

export const BlogCta: Block = {
  slug: 'blogCta',
  interfaceName: 'BlogCtaBlock',
  fields: [
    {
      name: 'heading',
      type: 'text',
      label: 'Heading',
    },
    {
      name: 'body',
      type: 'textarea',
      label: 'Body text',
    },
    {
      name: 'phone',
      type: 'text',
      label: 'Phone number',
    },
  ],
  labels: {
    plural: 'Blog CTAs',
    singular: 'Blog CTA',
  },
}
