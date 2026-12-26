import { createFileRoute } from '@tanstack/react-router'
import { seo } from '~admin/config/app'
import { NewCategoryPage } from '~admin/features/oralCategories/NewCategoryPage'
import { m } from '~admin/paraglide/messages.js'

export const Route = createFileRoute('/_authenticated/_staff/oral-categories/add')({
  head: () => ({ meta: seo({ title: m['oralCategories.add']() }) }),
  staticData: { backLabel: m['oralCategories.add'] },
  component: NewCategoryPage,
})
