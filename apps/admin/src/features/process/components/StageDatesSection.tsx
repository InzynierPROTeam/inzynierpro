import { ManagedChambersData } from '~admin/features/chambers/components/ManagedChambersData'
import { m } from '~admin/paraglide/messages.js'

import { processRouteApi } from '../utils'
import { ManagedProcessData } from './ManagedProcessData'
import { StageDateGrid } from './StageDateGrid'

export const StageDatesSection = () => {
  const params = processRouteApi.useParams()
  const { generalChamberId } = params

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['process.dates']()}</h2>
      <ManagedChambersData
        isDataEmpty={({ sessions }) =>
          !sessions.some(session => session.generalChamberId === generalChamberId)
        }
      >
        {({ sessions, districtChambers }) => (
          <ManagedProcessData params={params}>
            {process => (
              <StageDateGrid
                sessions={sessions.filter(session => session.generalChamberId === generalChamberId)}
                districtChambers={districtChambers.filter(
                  chamber => chamber.generalChamberId === generalChamberId,
                )}
                process={process}
              />
            )}
          </ManagedProcessData>
        )}
      </ManagedChambersData>
    </div>
  )
}
