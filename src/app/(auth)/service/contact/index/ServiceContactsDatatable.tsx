'use client'

import {
  AboutContactsDatatable,
  type AboutContactRow,
} from '../../../about/contact/index/AboutContactsDatatable'

export type ServiceContactRow = AboutContactRow

export function ServiceContactsDatatable({ rows }: { rows: ServiceContactRow[] }) {
  return <AboutContactsDatatable emptyMessage="No service page data found" rows={rows} />
}
