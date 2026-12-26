import type { PathCatalogue } from '@inzpro/api-contracts/modules/path-catalogue/responses'
import { Card, CardContent, CardHeader, CardTitle } from '@inzpro/ui/components/card'
import { m } from '~admin/paraglide/messages.js'

import { CataloguePathRow } from './CataloguePathRow'

type CataloguePathsProps = { catalogue: PathCatalogue }

export const CataloguePaths = ({ catalogue }: CataloguePathsProps) => (
  <Card>
    <CardHeader>
      <CardTitle>
        <h2>{m['pathCatalogue.paths']()}</h2>
      </CardTitle>
    </CardHeader>
    <CardContent>
      <ul className="flex flex-col divide-y">
        {catalogue.paths.map(path => (
          <CataloguePathRow
            key={path.id}
            path={path}
            catalogue={catalogue}
          />
        ))}
      </ul>
    </CardContent>
  </Card>
)
