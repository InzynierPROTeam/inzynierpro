import type {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import { examPartValues, type ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { FieldError, FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { RadioGroup } from '@inzpro/ui/components/radio-group'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import type React from 'react'
import { RadioCard } from '~platform/components/RadioCard'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { getExamTypeIcon } from '~platform/features/onboarding/utils/icons'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { examPartLabels, recalledExamDate, recalledExamSessionsQueryOptions } from '../../utils'

type RecalledExamPartFieldProps = {
  form: RecalledQuestionSetFormApi
  pathId: UserQualificationPath['id']
  disabled: boolean
}

export const RecalledExamPartField: React.FC<RecalledExamPartFieldProps> = ({
  form,
  pathId,
  disabled,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <FieldSet>
      <FieldLegend id="recalled-set-part">Część egzaminu</FieldLegend>
      <SuspenseQueryWrapper
        fallback={<RecalledExamPartSkeleton />}
        errorFallback={() => <FieldError>Nie udało się wczytać Twoich sesji.</FieldError>}
      >
        <SuspenseInfiniteQuery
          options={recalledExamSessionsQueryOptions(user.id, pathId)}
          isDataEmpty={() => false}
        >
          {({ data: sessions }) => (
            <RecalledExamPartChoice
              form={form}
              sessions={sessions}
              disabled={disabled}
            />
          )}
        </SuspenseInfiniteQuery>
      </SuspenseQueryWrapper>
    </FieldSet>
  )
}

type RecalledExamPartChoiceProps = {
  form: RecalledQuestionSetFormApi
  sessions: ReadonlyArray<UserExamGoal>
  disabled: boolean
}

const RecalledExamPartChoice: React.FC<RecalledExamPartChoiceProps> = ({
  form,
  sessions,
  disabled,
}) => {
  const syncExamDate = ({ value }: { value: ExamPart }) =>
    form.setFieldValue(
      'examDate',
      recalledExamDate(sessions, value, form.getFieldValue('examSessionId')),
    )

  return (
    <form.Field
      name="examPart"
      listeners={{ onChange: syncExamDate }}
    >
      {field => (
        <RadioGroup
          aria-labelledby="recalled-set-part"
          className="grid-cols-2"
          value={field.state.value}
          onValueChange={field.handleChange}
          disabled={disabled}
        >
          {examPartValues.map(part => (
            <RadioCard
              key={part}
              value={part}
              label={examPartLabels[part]}
              icon={getExamTypeIcon(part)}
            />
          ))}
        </RadioGroup>
      )}
    </form.Field>
  )
}

const RecalledExamPartSkeleton = () => (
  <div className="grid grid-cols-2 gap-3">
    {examPartValues.map(part => (
      <Skeleton
        key={part}
        className="h-16 rounded-2xl max-sm:h-14"
      />
    ))}
  </div>
)
