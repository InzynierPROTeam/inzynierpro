import { CategoryFilter } from '~admin/features/content/components/CategoryFilter'
import { PathFilter } from '~admin/features/content/components/PathFilter'
import { WorkItemsFilter } from '~admin/features/content/components/WorkItemsFilter'

import { oralQuestionsRoute } from '../../utils/routes'
import type { OralQuestionsSearch } from '../../validation'
import { StateFilter } from './StateFilter'

export const OralCatalogueFilters = () => {
  const { categoryId, pathId, openWorkItems } = oralQuestionsRoute.useSearch()
  const navigate = oralQuestionsRoute.useNavigate()

  const filterBy = (filters: Partial<OralQuestionsSearch>) =>
    void navigate({
      search: previous => ({ ...previous, ...filters, page: undefined }),
      replace: true,
    })

  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      <StateFilter />
      <WorkItemsFilter
        openWorkItems={openWorkItems}
        onChange={value => filterBy({ openWorkItems: value })}
      />
      <CategoryFilter
        categoryId={categoryId}
        onChange={value => filterBy({ categoryId: value })}
      />
      <PathFilter
        pathId={pathId}
        onChange={value => filterBy({ pathId: value })}
      />
    </div>
  )
}
