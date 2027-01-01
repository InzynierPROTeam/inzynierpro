import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import { recommendedSubcategorySize } from '@inzpro/domain/modules/learning-content/oral-question-category'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'

import { useEditOralCategoryMutation } from '../hooks/useEditOralCategoryMutation'
import { CategoryForm } from './CategoryForm'
import { CategoryPathsForm } from './CategoryPathsForm'
import { DeleteCategory } from './DeleteCategory'

type CategoryDetailsProps = {
  category: ManagedOralCategories['categories'][number]
  paths: ManagedOralCategories['paths']
}

export const CategoryDetails = ({ category, paths }: CategoryDetailsProps) => {
  const mutation = useEditOralCategoryMutation()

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
      <p className="text-muted-foreground text-sm wrap-anywhere">
        {category.documentTitle
          ? joinWithDivider([m['oralCategories.document'](), category.documentTitle], ' · ')
          : m['oralCategories.topic']()}
      </p>
      {category.children.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-semibold">{m['oralCategories.children']()}</h2>
          <ol className="flex list-inside list-decimal flex-col gap-2">
            {category.children.map(child => (
              <li
                className="wrap-anywhere"
                key={child.id}
              >
                {child.name} ({child.questionCount})
                {child.questionCount < recommendedSubcategorySize && (
                  <p className="text-muted-foreground text-sm">{m['oralCategories.warning']()}</p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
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
