import { StageDatePayload } from '@inzpro/api-contracts/modules/admin-process/requests'
import type {
  ManagedProcessStage,
  ManagedStageDate,
} from '@inzpro/api-contracts/modules/admin-process/responses'
import type { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import type { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { formatDateTime } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { Schema } from 'effect'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'
import { m } from '~admin/paraglide/messages.js'

import { useCheckStageDateMutation } from '../hooks/useCheckStageDateMutation'
import { useDeleteStageDateMutation } from '../hooks/useDeleteStageDateMutation'
import { useSaveStageDateMutation } from '../hooks/useSaveStageDateMutation'
import { AddRecord } from './AddRecord'
import { StageDateForm, type StageDateValues } from './StageDateForm'

type StageDateCardProps = {
  stage: ManagedProcessStage
  examSessionId: ExamSessionId
  districtChamberId: DistrictChamberId | null
  date: ManagedStageDate | undefined
  shared: ManagedStageDate | undefined
}

const describe = ({ startsAt, endsAt, isConfirmed }: ManagedStageDate) =>
  joinWithDivider(
    [
      joinWithDivider([formatDateTime(startsAt), endsAt && formatDateTime(endsAt)], ' – '),
      !isConfirmed && m['process.unconfirmed'](),
    ],
    ' · ',
  )

export const StageDateCard = ({
  stage,
  examSessionId,
  districtChamberId,
  date,
  shared,
}: StageDateCardProps) => {
  const save = useSaveStageDateMutation()
  const check = useCheckStageDateMutation()
  const remove = useDeleteStageDateMutation()

  const saveDate = (entry: StageDateValues) =>
    save.mutateAsync({
      params: { stageId: stage.id },
      payload: Schema.decodeSync(StageDatePayload)({ ...entry, examSessionId, districtChamberId }),
    })

  if (date === undefined) {
    return (
      <li className="flex min-w-0 flex-col gap-3 rounded-xl border border-dashed p-4">
        <h3 className="font-medium wrap-anywhere">{stage.name}</h3>
        <p className="text-muted-foreground text-sm">
          {shared === undefined
            ? m['process.noDate']()
            : m['process.sharedApplies']({ date: describe(shared) })}
        </p>
        <AddRecord label={m['process.addDate']()}>
          {() => (
            <StageDateForm
              pending={save.isPending}
              save={saveDate}
            />
          )}
        </AddRecord>
      </li>
    )
  }

  const params = { dateId: date.id }

  return (
    <RecordCard
      title={stage.name}
      summary={describe(date)}
      checkedAt={date.checkedAt}
      actions={
        <RecordActions
          name={stage.name}
          pending={check.isPending || remove.isPending}
          check={() => check.mutateAsync({ params })}
          remove={() => remove.mutateAsync({ params })}
        />
      }
    >
      <StageDateForm
        date={date}
        pending={save.isPending}
        save={saveDate}
      />
    </RecordCard>
  )
}
