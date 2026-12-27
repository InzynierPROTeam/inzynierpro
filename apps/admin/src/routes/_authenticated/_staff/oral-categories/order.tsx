import { getManagedOralCategoriesQueryOptions } from '@inzpro/queries/modules/admin-oral-categories/queries'
import { createFileRoute } from '@tanstack/react-router'
import { Schema } from 'effect'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { CategoryOrderPage } from '~admin/features/oralCategories/CategoryOrderPage'
import { CategoryOrderSearch } from '~admin/features/oralCategories/validation'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/oral-categories/order')({
  validateSearch: Schema.toStandardSchemaV1(CategoryOrderSearch),
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedOralCategoriesQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['oralCategories.order']() }) }),
  staticData: { backLabel: m['oralCategories.order'] },
  component: CategoryOrderPage,
})
