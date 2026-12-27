import { Button } from '@inzpro/ui/components/button'
import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'

import { processRouteApi } from '../utils'
import { ManagedProcessData } from './ManagedProcessData'
import { StageCard } from './StageCard'

export const StagesSection = () => {
  const params = processRouteApi.useParams()

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <h2 className="text-lg font-medium">{m['process.stages']()}</h2>
      <ManagedProcessData
        params={params}
        isDataEmpty={({ stages }) => stages.length === 0}
      >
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
      <Button
        variant="outline"
        className="self-start"
        render={
          <Link
            to="/chambers/process/$generalChamberId/add-stage"
            params={params}
          />
        }
      >
        <Plus />
        {m['process.addStage']()}
      </Button>
    </div>
  )
}
