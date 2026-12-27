import { ProcessStagePayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import type { ManagedProcessStage } from '@inzpro/api-contracts/modules/admin-process/responses'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'

import { useCheckProcessStageMutation } from '../hooks/useCheckProcessStageMutation'
import { useEditProcessStageMutation } from '../hooks/useEditProcessStageMutation'
import { stagePhaseLabel } from '../lib/stage-phase-label'
import { StageForm } from './StageForm'

type StageCardProps = { stage: ManagedProcessStage }

export const StageCard = ({ stage }: StageCardProps) => {
  const edit = useEditProcessStageMutation()
  const check = useCheckProcessStageMutation()
  const params = { stageId: stage.id }

  return (
    <RecordCard
      title={`${stage.sortOrder}. ${stage.name}`}
      summary={joinWithDivider([stagePhaseLabel(stage.phase), stage.code], ' · ')}
      published={stage.published}
      checkedAt={stage.checkedAt}
      actions={
        <RecordActions
          name={stage.name}
          pending={check.isPending}
          check={() => check.mutateAsync({ params })}
        />
      }
    >
      <StageForm
        stage={stage}
        pending={edit.isPending}
        save={async entry =>
          edit.mutateAsync({ params, payload: Schema.decodeSync(ProcessStagePayload)(entry) })
        }
      />
    </RecordCard>
  )
}
