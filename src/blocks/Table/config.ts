import type { Block } from 'payload'

export const Table: Block = {
  slug: 'table',
  interfaceName: 'TableBlock',
  fields: [
    {
      name: 'hasHeaderRow',
      type: 'checkbox',
      defaultValue: true,
      label: 'First row is a header',
    },
    {
      name: 'rows',
      type: 'array',
      required: true,
      fields: [
        {
          name: 'cells',
          type: 'array',
          required: true,
          fields: [
            {
              name: 'text',
              type: 'text',
              label: false,
            },
          ],
          labels: {
            singular: 'Cell',
            plural: 'Cells',
          },
        },
      ],
      labels: {
        singular: 'Row',
        plural: 'Rows',
      },
    },
  ],
}
