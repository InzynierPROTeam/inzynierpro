import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { Badge } from '@inzpro/ui/components/badge'
import { joinWithDivider } from '@inzpro/utils/string'
import { m } from '~admin/paraglide/messages.js'

import { PathPublication } from './PathPublication'

type CataloguePathRowProps = {
  path: PathCatalogue['paths'][number]
  catalogue: PathCatalogue
}

export const CataloguePathRow = ({ path, catalogue }: CataloguePathRowProps) => {
  const parts = joinWithDivider([
    catalogue.specializations.find(({ id }) => id === path.specializationId)?.name,
    catalogue.kinds.find(({ id }) => id === path.qualificationKindId)?.name,
    catalogue.scopes.find(({ id }) => id === path.qualificationScopeId)?.name,
  ])

  return (
    <li className="flex min-w-0 flex-col items-start gap-2 py-3 md:flex-row md:items-center">
      <div className="min-w-0 flex-1 text-sm wrap-anywhere">
        <p className="font-medium">{path.name}</p>
        <p className="text-muted-foreground">{parts}</p>
        <p className="text-muted-foreground">
          {m['pathCatalogue.assignments']({ count: path.assignmentCount })}
        </p>
      </div>
      <Badge variant={path.published ? 'primary' : 'secondary'}>
        {path.published ? m['pathCatalogue.published']() : m['pathCatalogue.unpublished']()}
      </Badge>
      <PathPublication path={path} />
    </li>
  )
}
