import type { CollectionConfig } from 'payload'

import { authenticated } from '../../access/authenticated'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: authenticated,
    create: authenticated,
    delete: authenticated,
    read: authenticated,
    unlock: () => false,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['name', 'email', 'phone'],
    useAsTitle: 'name',
  },
  auth: true,
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'phone',
      type: 'text',
    },
    {
      name: 'image',
      type: 'text',
    },
    {
      name: 'address',
      type: 'textarea',
    },
  ],
  timestamps: true,
}
