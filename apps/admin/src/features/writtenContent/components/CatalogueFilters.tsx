import { DocumentFilter } from './DocumentFilter'
import { PathFilter } from './PathFilter'
import { StateFilter } from './StateFilter'
import { WorkItemsFilter } from './WorkItemsFilter'

export const CatalogueFilters = () => (
  <div className="flex min-w-0 flex-wrap gap-2">
    <StateFilter />
    <WorkItemsFilter />
    <DocumentFilter />
    <PathFilter />
  </div>
)
