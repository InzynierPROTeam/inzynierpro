import { getManagedOralCategoriesQueryOptions } from '@inzpro/queries/modules/admin-oral-categories/queries'
import { createFileRoute } from '@tanstack/react-router'
import { constVoid } from 'effect/Function'
import { seo } from '~admin/config/app'
import { CategoryPage } from '~admin/features/oralCategories/CategoryPage'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/oral-categories/$categoryId')({
  loader: ({ context: { queryClient, session } }) => {
    void queryClient
      .query(getManagedOralCategoriesQueryOptions(apiHttpClient, session.user.id))
      .catch(constVoid)
  },
  head: () => ({ meta: seo({ title: m['oralCategories.title']() }) }),
  staticData: { backLabel: m['oralCategories.title'] },
  component: CategoryPage,
})
