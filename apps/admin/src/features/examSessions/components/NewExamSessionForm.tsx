import { NewExamSessionPayload } from '@inzpro/api-contracts/modules/admin-chambers/requests'
import type { ManagedChambers } from '@inzpro/api-contracts/modules/admin-chambers/responses'
import { Schema } from 'effect'
import { useState } from 'react'
import { SelectField } from '~admin/components/SelectField'
import { m } from '~admin/paraglide/messages.js'

import { useCreateExamSessionMutation } from '../hooks/useCreateExamSessionMutation'
import { ExamSessionForm } from './ExamSessionForm'

type NewExamSessionFormProps = { generalChambers: ManagedChambers['generalChambers'] }

export const NewExamSessionForm = ({ generalChambers }: NewExamSessionFormProps) => {
  const mutation = useCreateExamSessionMutation()
  const [picked, setPicked] = useState<string>()
  const generalChamberId = picked ?? generalChambers[0]?.id

  return (
    <div className="flex w-full max-w-2xl min-w-0 flex-col gap-5">
      <SelectField
        label={m['examSessions.generalChamber']()}
        value={generalChamberId}
        items={generalChambers.map(({ id, shortName }) => ({ value: id, label: shortName }))}
        onChange={setPicked}
      />
      <ExamSessionForm
        entry={{
          name: '',
          writtenAt: '',
          isConfirmed: false,
          oralPlanningAt: '',
          selectionClosesAt: '',
          published: false,
        }}
        pending={mutation.isPending}
        save={async entry =>
          mutation.mutateAsync({
            payload: Schema.decodeUnknownSync(NewExamSessionPayload)({
              ...entry,
              generalChamberId,
            }),
          })
        }
      />
    </div>
  )
}
