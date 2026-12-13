import { CategoryFilter } from './CategoryFilter'
import { PathFilter } from './PathFilter'
import { StateFilter } from './StateFilter'
import { WorkItemsFilter } from './WorkItemsFilter'

export const OralCatalogueFilters = () => (
  <div className="flex min-w-0 flex-wrap gap-2">
    <StateFilter />
    <WorkItemsFilter />
    <CategoryFilter />
    <PathFilter />
  </div>
)
