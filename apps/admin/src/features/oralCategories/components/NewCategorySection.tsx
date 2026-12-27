import type { CreateOralCategoryRequest } from '@inzpro/api-client/modules/admin-oral-categories'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { createOralCategory } from '../actions'
import { useInvalidateOralCategories } from '../hooks/useInvalidateOralCategories'
import { CategoryForm } from './CategoryForm'

export const NewCategorySection = () => {
  const invalidate = useInvalidateOralCategories()
  const navigate = useNavigate()

  const mutation = useMutation({
    mutationFn: createOralCategory,
    onSuccess: async ({ id }) => {
      await invalidate()
      await navigate({
        to: '/oral-categories/$categoryId',
        params: { categoryId: id },
        replace: true,
      })
    },
  })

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
