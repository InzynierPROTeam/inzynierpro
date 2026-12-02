import type { UserQualificationPath } from '@inzpro/api-contracts/modules/preparation/responses'
import { maximumPageLimit, PageLimit } from '@inzpro/domain/common/pagination'
import type { ExamPart } from '@inzpro/domain/modules/preparation/exam-access'
import { districtChambersQueryOptions } from '@inzpro/queries/modules/exam-calendar/queries'
import { goalHistoryInfiniteQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { Button } from '@inzpro/ui/components/button'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { useSelector } from '@tanstack/react-form'
import { LoaderCircle } from 'lucide-react'
import type React from 'react'
import {
  SuspenseInfiniteQuery,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { apiHttpClient } from '~platform/lib/api-client'

import { useRecalledQuestionSetForm } from '../../hooks/useRecalledQuestionSetForm'
import { defaultRecalledExamPart, recalledExamSessionChoices } from '../../utils'
import { RecalledExamChamberField } from './RecalledExamChamberField'
import { RecalledExamDateField } from './RecalledExamDateField'
import { RecalledExamPathField } from './RecalledExamPathField'
import { RecalledExamSessionFields } from './RecalledExamSessionFields'
import { RecalledQuestionsField } from './RecalledQuestionsField'

type RecalledQuestionSetFormProps = {
  paths: ReadonlyArray<UserQualificationPath>
  initialPath: UserQualificationPath
  initialExamPart?: ExamPart
  onDone: () => void
}

export const RecalledQuestionSetForm: React.FC<RecalledQuestionSetFormProps> = ({
  paths,
  initialPath,
  initialExamPart = defaultRecalledExamPart(initialPath.accessScope),
  onDone,
}) => {
  const {
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const form = useRecalledQuestionSetForm(initialPath, initialExamPart, onDone)
  const pathId = useSelector(form.store, state => state.values.qualificationPathId)
  const isSubmitting = useSelector(form.store, state => state.isSubmitting)
  const path = paths.find(candidate => candidate.id === pathId) ?? initialPath

  const submit = (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()

    void form.handleSubmit()
  }

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={submit}
      noValidate
    >
      {paths.length > 1 && (
        <RecalledExamPathField
          form={form}
          paths={paths}
          disabled={isSubmitting}
        />
      )}
      <SuspenseQueryWrapper fallback={<Skeleton className="h-64" />}>
        <SuspenseInfiniteQuery
          options={goalHistoryInfiniteQueryOptions(apiHttpClient, user.id, {
            params: { qualificationPathId: path.id },
            query: { limit: PageLimit.make(maximumPageLimit) },
          })}
          isDataEmpty={() => false}
        >
          {({ data }) => (
            <RecalledExamSessionFields
              form={form}
              sessions={recalledExamSessionChoices(data.pages.flatMap(page => page.data))}
              disabled={isSubmitting}
            />
          )}
        </SuspenseInfiniteQuery>
        <SuspenseQuery
          options={districtChambersQueryOptions(apiHttpClient, {
            query: {
              generalChamberId: path.generalChamberId,
              limit: PageLimit.make(maximumPageLimit),
            },
          })}
          isDataEmpty={() => false}
        >
          {chambers => (
            <RecalledExamChamberField
              form={form}
              chambers={chambers.data}
              disabled={isSubmitting}
            />
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
      <RecalledExamDateField
        form={form}
        disabled={isSubmitting}
      />
      <RecalledQuestionsField
        form={form}
        disabled={isSubmitting}
      />
      <Button
        type="submit"
        disabled={isSubmitting}
      >
        {isSubmitting && <LoaderCircle className="animate-spin" />}
        Wyślij pytania
      </Button>
    </form>
  )
}
