import type { WrittenRevisionsResponse } from '@inzpro/api-contracts/modules/written-content/responses'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  getWrittenRevisionQueryOptions,
  listWrittenRevisionsQueryOptions,
} from '@inzpro/queries/modules/written-content/queries'
import { Field, FieldLabel } from '@inzpro/ui/components/field'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Select, SelectContent, SelectTrigger, SelectValue } from '@inzpro/ui/components/select'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Schema } from 'effect'
import { useId } from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { SideBySide } from '~admin/features/content/components/SideBySide'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useQuestionPage } from '../hooks/useQuestionPage'
import { revisionsRequest } from '../utils/requests'
import { revisionDifferences } from '../utils/revisions'
import { questionRouteApi } from '../utils/routes'
import { ComparedRevision } from './ComparedRevision'
import { QuestionBoundary } from './QuestionBoundary'
import { RevisionContentSkeleton } from './RevisionContent'
import { RevisionOptions } from './RevisionOptions'

export const ComparisonSection = () => (
  <section
    aria-labelledby="question-comparison"
    className="app-layout-section gap-4 empty:hidden"
  >
    <QuestionBoundary fallback={null}>
      <ComparisonContent />
    </QuestionBoundary>
  </section>
)

const revisionTotal = ({ meta }: WrittenRevisionsResponse) => meta.total

const ComparisonContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()
  const { page } = useQuestionPage('revisionsPage')

  return (
    <SuspenseQuery
      options={{
        ...listWrittenRevisionsQueryOptions(
          apiHttpClient,
          session.user.id,
          revisionsRequest(questionId, { revisionsPage: page }),
        ),
        select: revisionTotal,
      }}
      isDataEmpty={total => total < 2}
      noDataFallback={null}
    >
      {() => (
        <>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle id="question-comparison">
                {m['writtenContent.compare']()}
              </SectionHeaderTitle>
            </SectionHeaderContent>
          </SectionHeader>
          <div className="flex min-w-0 flex-col gap-3 md:flex-row">
            <RevisionSelect
              side="left"
              label={m['writtenContent.compareFirst']()}
            />
            <RevisionSelect
              side="right"
              label={m['writtenContent.compareSecond']()}
            />
          </div>
          <SuspenseQueryWrapper fallback={<ComparisonSkeleton />}>
            <ComparedRevisions />
          </SuspenseQueryWrapper>
        </>
      )}
    </SuspenseQuery>
  )
}

type RevisionSelectProps = {
  side: 'left' | 'right'
  label: string
}

const RevisionSelect: React.FC<RevisionSelectProps> = ({ side, label }) => {
  const id = useId()
  const revisionId = questionRouteApi.useSearch({ select: search => search[side] })
  const navigate = questionRouteApi.useNavigate()

  const changeRevision = (value: string | null) =>
    void navigate({
      search: previous => ({
        ...previous,
        [side]: value ? Schema.decodeSync(QuestionRevisionId)(value) : undefined,
      }),
      replace: true,
      resetScroll: false,
    })

  return (
    <Field className="min-w-0 md:flex-1">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <SuspenseQueryWrapper fallback={<Skeleton className="h-9 w-full rounded-3xl" />}>
        <Select
          value={revisionId ?? ''}
          onValueChange={changeRevision}
        >
          <SelectTrigger
            id={id}
            className="w-full min-w-0 *:data-[slot=select-value]:block *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:truncate"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <RevisionOptions />
          </SelectContent>
        </Select>
      </SuspenseQueryWrapper>
    </Field>
  )
}

const ComparedRevisions = () => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()
  const { left, right } = questionRouteApi.useSearch()

  if (!left || !right) {
    return null
  }

  const revisionOptions = (revisionId: QuestionRevisionId) =>
    getWrittenRevisionQueryOptions(apiHttpClient, session.user.id, {
      params: { questionId, revisionId },
    })

  return (
    <SuspenseQuery
      options={revisionOptions(left)}
      isDataEmpty={() => false}
    >
      {first => (
        <SuspenseQuery
          options={revisionOptions(right)}
          isDataEmpty={() => false}
        >
          {second => (
            <SideBySide
              first={<ComparedRevision revision={first} />}
              second={
                <ComparedRevision
                  revision={second}
                  changed={revisionDifferences(first, second)}
                />
              }
            />
          )}
        </SuspenseQuery>
      )}
    </SuspenseQuery>
  )
}

const ComparisonSkeleton = () => (
  <SideBySide
    first={<RevisionContentSkeleton />}
    second={<RevisionContentSkeleton />}
  />
)
