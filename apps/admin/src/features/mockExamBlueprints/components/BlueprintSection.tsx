import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { blueprintRouteApi } from '../utils'
import { BlueprintDetails } from './BlueprintDetails'
import { ManagedBlueprints } from './ManagedBlueprints'

export const BlueprintSection = () => {
  const { blueprintId } = blueprintRouteApi.useParams()

  return (
    <section className="app-layout-section gap-6">
      <BackLink fallback={{ to: '/mock-exam-blueprints' }} />
      <ManagedBlueprints>
        {data => {
          const blueprint = data.blueprints.find(({ id }) => id === blueprintId)

          return blueprint ? (
            <BlueprintDetails
              key={blueprint.id}
              blueprint={blueprint}
              data={data}
            />
          ) : (
            <p className="text-muted-foreground text-sm">{m['mockExamBlueprints.notFound']()}</p>
          )
        }}
      </ManagedBlueprints>
    </section>
  )
}
