import type { CreateOralCategoryRequest } from '@inzpro/api-client/modules/admin-oral-categories'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { useCreateOralCategoryMutation } from '../hooks/useCreateOralCategoryMutation'
import { CategoryForm } from './CategoryForm'

export const NewCategorySection = () => {
  const mutation = useCreateOralCategoryMutation()

  const create = async (payload: CreateOralCategoryRequest['payload']) => {
    await mutation.mutateAsync({ payload })
  }

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/oral-categories' }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['oralCategories.add']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <CategoryForm
        name=""
        description={null}
        pending={mutation.isPending}
        save={create}
      />
    </section>
  )
}
