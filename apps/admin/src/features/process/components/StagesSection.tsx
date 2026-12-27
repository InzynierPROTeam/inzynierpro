import { NewProcessStagePayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

import { useCreateProcessStageMutation } from '../hooks/useCreateProcessStageMutation'
import { processRouteApi } from '../utils'
import { AddRecord } from './AddRecord'
import { ManagedProcessData } from './ManagedProcessData'
import { StageCard } from './StageCard'
import { StageForm } from './StageForm'

export const StagesSection = () => {
  const params = processRouteApi.useParams()
  const create = useCreateProcessStageMutation()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['process.stages']()}</h2>
      <ManagedProcessData>
        {({ stages }) => (
          <ul className="flex min-w-0 flex-col gap-3">
            {stages.map(stage => (
              <StageCard
                key={stage.id}
                stage={stage}
              />
            ))}
          </ul>
        )}
      </ManagedProcessData>
      <AddRecord label={m['process.addStage']()}>
        {close => (
          <StageForm
            pending={create.isPending}
            save={async entry => {
              await create.mutateAsync({
                params,
                payload: Schema.decodeSync(NewProcessStagePayload)(entry),
              })
              close()
            }}
          />
        )}
      </AddRecord>
    </div>
  )
}
