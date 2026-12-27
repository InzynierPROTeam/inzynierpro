import { getManagedOralCategoriesQueryOptions } from '@inzpro/queries/modules/admin-oral-categories/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { OralCategoriesPage } from '~admin/features/oralCategories/OralCategoriesPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { PageSearch } from '~admin/utils/table-search'

export const Route = createFileRoute('/_authenticated/_staff/oral-categories/')({
  validateSearch: Schema.toStandardSchemaV1(PageSearch),
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedOralCategoriesQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['oralCategories.title']() }) }),
  staticData: { backLabel: m['oralCategories.title'] },
  component: OralCategoriesPage,
})
