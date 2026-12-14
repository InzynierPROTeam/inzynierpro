import { CategoryFilter } from '~admin/features/content/components/CategoryFilter'
import { PathFilter } from '~admin/features/content/components/PathFilter'
import { WorkItemsFilter } from '~admin/features/content/components/WorkItemsFilter'

import { knowledgeChecksRoute } from '../../utils/routes'
import type { KnowledgeChecksSearch } from '../../validation'
import { KnowledgeCheckStateSelect } from './KnowledgeCheckStateSelect'
import { ReapprovalSelect } from './ReapprovalSelect'

export const KnowledgeCheckFilters = () => {
  const { state, reapproval, categoryId, pathId, openWorkItems } = knowledgeChecksRoute.useSearch()
  const navigate = knowledgeChecksRoute.useNavigate()

  const filterBy = (filters: Partial<KnowledgeChecksSearch>) =>
    void navigate({
      search: previous => ({ ...previous, ...filters, page: undefined }),
      replace: true,
    })

  return (
    <div className="flex min-w-0 flex-wrap gap-2">
      <ReapprovalSelect
        reapproval={reapproval}
        onChange={value => filterBy({ reapproval: value })}
      />
      <KnowledgeCheckStateSelect
        state={state}
        onChange={value => filterBy({ state: value })}
      />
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
