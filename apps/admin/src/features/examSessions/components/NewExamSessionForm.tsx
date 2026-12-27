import { NewExamSessionPayload } from '@inzpro/api-contracts/modules/admin-chambers/requests'
import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { Schema } from 'effect'

import { useCreateExamSessionMutation } from '../hooks/useCreateExamSessionMutation'
import { ExamSessionForm } from './ExamSessionForm'

type NewExamSessionFormProps = { generalChambers: ManagedChambers['generalChambers'] }

export const NewExamSessionForm = ({ generalChambers }: NewExamSessionFormProps) => {
  const mutation = useCreateExamSessionMutation()

  return (
    <ExamSessionForm
      entry={{
        generalChamberId: generalChambers[0]?.id ?? '',
        name: '',
        writtenAt: '',
        isConfirmed: false,
        oralPlanningAt: '',
        selectionClosesAt: '',
        published: false,
        sourceUrl: '',
      }}
      generalChambers={generalChambers}
      pending={mutation.isPending}
      save={async entry =>
        mutation.mutateAsync({ payload: Schema.decodeSync(NewExamSessionPayload)(entry) })
      }
    />
  )
}
