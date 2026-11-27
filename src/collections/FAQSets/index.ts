import type { CollectionConfig } from 'payload'

const noDirectPayloadAccess = () => false

export const FAQSets: CollectionConfig<'faq-sets'> = {
  slug: 'faq-sets',
  access: {
    create: noDirectPayloadAccess,
    delete: noDirectPayloadAccess,
    read: noDirectPayloadAccess,
    update: noDirectPayloadAccess,
  },
  admin: {
    hidden: true,
    useAsTitle: 'name',
  },
  fields: [
    {
      name: 'name',
      type: 'text',
      required: true,
      unique: true,
      maxLength: 160,
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      maxLength: 160,
    },
    {
      name: 'heading',
      type: 'text',
      required: true,
      defaultValue: 'Frequently asked questions',
      maxLength: 300,
    },
    {
      name: 'kind',
      type: 'select',
      required: true,
      defaultValue: 'standard',
      options: [
        { label: 'Reusable page/blog set', value: 'standard' },
        { label: 'Default branch template', value: 'branch-template' },
      ],
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      required: true,
    },
    {
      name: 'targetPaths',
      type: 'array',
      admin: {
        description: 'Optional exact website paths for hard-coded AEO pages, such as /sell-gold.',
      },
      maxRows: 100,
      fields: [
        {
          name: 'path',
          type: 'text',
          required: true,
          maxLength: 500,
        },
      ],
    },
    {
      name: 'faqs',
      type: 'array',
      required: true,
      minRows: 1,
      maxRows: 50,
      fields: [
        {
          name: 'question',
          type: 'text',
          required: true,
          maxLength: 500,
        },
        {
          name: 'answer',
          type: 'textarea',
          required: true,
          maxLength: 5000,
        },
      ],
    },
  ],
  timestamps: true,
}
