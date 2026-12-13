import type { WrittenRevisionsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  getWrittenRevisionQueryOptions,
  listWrittenRevisionsQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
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
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { useQuestionPage } from '../hooks/useQuestionPage'
import { revisionsRequest } from '../utils/requests'
import { revisionDifferences } from '../utils/revisions'
import { questionRouteApi } from '../utils/routes'
import { QuestionBoundary } from './QuestionBoundary'
import { RevisionContent, RevisionContentSkeleton } from './RevisionContent'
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
                {m['content.compare']()}
              </SectionHeaderTitle>
            </SectionHeaderContent>
          </SectionHeader>
          <div className="flex min-w-0 flex-col gap-3 md:flex-row">
            <RevisionSelect
              side="left"
              label={m['content.compareFirst']()}
            />
            <RevisionSelect
              side="right"
              label={m['content.compareSecond']()}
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
            <div className="flex min-w-0 flex-col gap-6 md:flex-row">
              <div className="min-w-0 md:flex-1">
                <RevisionContent revision={first} />
              </div>
              <div className="min-w-0 border-t pt-6 md:flex-1 md:border-t-0 md:border-l md:pt-0 md:pl-6">
                <RevisionContent
                  revision={second}
                  changed={revisionDifferences(first, second)}
                />
              </div>
            </div>
          )}
        </SuspenseQuery>
      )}
    </SuspenseQuery>
  )
}

const ComparisonSkeleton = () => (
  <div className="flex min-w-0 flex-col gap-6 md:flex-row">
    <div className="min-w-0 md:flex-1">
      <RevisionContentSkeleton />
    </div>
    <div className="min-w-0 border-t pt-6 md:flex-1 md:border-t-0 md:border-l md:pt-0 md:pl-6">
      <RevisionContentSkeleton />
    </div>
  </div>
)
