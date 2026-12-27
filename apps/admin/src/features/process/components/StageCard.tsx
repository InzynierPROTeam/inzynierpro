import type { ManagedProcessStage } from '@inzpro/api-contracts/modules/admin-process/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { EditRecordLink } from '~admin/features/chambers/components/EditRecordLink'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'

import { useCheckProcessStageMutation } from '../hooks/useCheckProcessStageMutation'
import { stagePhaseLabel } from '../lib/stage-phase-label'
import { processRouteApi } from '../utils'

type StageCardProps = { stage: ManagedProcessStage }

export const StageCard = ({ stage }: StageCardProps) => {
  const routeParams = processRouteApi.useParams()
  const check = useCheckProcessStageMutation()
  const params = { stageId: stage.id }

  return (
    <RecordCard
      title={`${stage.sortOrder}. ${stage.name}`}
      summary={joinWithDivider([stagePhaseLabel(stage.phase), stage.code], ' · ')}
      published={stage.published}
      checkedAt={stage.checkedAt}
      actions={
        <>
          <EditRecordLink
            link={
              <Link
                to="/chamber-process/$generalChamberId/stages/$stageId"
                params={{ ...routeParams, stageId: stage.id }}
              />
            }
          />
          <RecordActions
            name={stage.name}
            pending={check.isPending}
            check={() => check.mutateAsync({ params })}
          />
        </>
      }
    />
  )
}
