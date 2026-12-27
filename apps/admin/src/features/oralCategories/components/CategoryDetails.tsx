import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { useMutation } from '@tanstack/react-query'

import { editOralCategory } from '../actions'
import { useInvalidateOralCategories } from '../hooks/useInvalidateOralCategories'
import { CategoryForm } from './CategoryForm'
import { CategoryPathsForm } from './CategoryPathsForm'
import { DeleteCategory } from './DeleteCategory'

type CategoryDetailsProps = {
  category: ManagedOralCategories['categories'][number]
  paths: ManagedOralCategories['paths']
}

export const CategoryDetails = ({ category, paths }: CategoryDetailsProps) => {
  const invalidate = useInvalidateOralCategories()
  const mutation = useMutation({ mutationFn: editOralCategory, onSuccess: invalidate })

  return (
    <>
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{category.name}</SectionHeaderTitle>
        </SectionHeaderContent>
        <SectionHeaderActions>
          <DeleteCategory category={category} />
        </SectionHeaderActions>
      </SectionHeader>
      <CategoryForm
        name={category.name}
        description={category.description}
        pending={mutation.isPending}
        save={payload => mutation.mutateAsync({ params: { categoryId: category.id }, payload })}
      />
      <CategoryPathsForm
        category={category}
        paths={paths}
      />
    </>
  )
}
