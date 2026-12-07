import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { Field, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@inzpro/ui/components/select'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { TextSkeleton } from '@inzpro/ui/components/text-skeleton'
import type React from 'react'
import {
  SuspenseInfiniteQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'

import type { RecalledQuestionSetFormApi } from '../../hooks/useRecalledQuestionSetForm'
import { recalledExamDate, recalledExamSessionsQueryOptions } from '../../utils'

type RecalledExamSessionFieldProps = {
  form: RecalledQuestionSetFormApi
  pathId: UserQualificationPath['id']
  disabled: boolean
}

export const RecalledExamSessionField: React.FC<RecalledExamSessionFieldProps> = ({
  form,
  pathId,
  disabled,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      fallback={<RecalledExamSessionFieldSkeleton />}
      errorFallback={() => <FieldError>Nie udało się wczytać Twoich sesji.</FieldError>}
    >
      <SuspenseInfiniteQuery
        options={recalledExamSessionsQueryOptions(user.id, pathId)}
        isDataEmpty={sessions => sessions.length <= 1}
        noDataFallback={null}
      >
        {({ data: sessions }) => (
          <form.Field name="examSessionId">
            {field => (
              <Field>
                <FieldLabel htmlFor="recalled-set-session">Sesja egzaminacyjna</FieldLabel>
                <Select
                  items={sessions.map(goal => ({
                    value: goal.examSessionId,
                    label: goal.sessionName,
                  }))}
                  value={field.state.value}
                  onValueChange={(examSessionId: string | null) => {
                    if (examSessionId === null) {
                      return
                    }

                    field.handleChange(examSessionId)
                    form.setFieldValue(
                      'examDate',
                      recalledExamDate(sessions, form.getFieldValue('examPart'), examSessionId),
                    )
                  }}
                  disabled={disabled}
                >
                  <SelectTrigger
                    id="recalled-set-session"
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map(goal => (
                      <SelectItem
                        key={goal.examSessionId}
                        value={goal.examSessionId}
                      >
                        {goal.sessionName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
        )}
      </SuspenseInfiniteQuery>
    </SuspenseQueryWrapper>
  )
}

const RecalledExamSessionFieldSkeleton = () => (
  <div className="flex flex-col gap-3">
    <TextSkeleton
      size="sm"
      className="w-32"
    />
    <Skeleton className="h-9 rounded-3xl" />
  </div>
)
