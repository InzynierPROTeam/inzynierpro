import type {
  WrittenQuestionDetails,
  WrittenRevision,
} from '@inzpro/api-contracts/modules/written-content/responses'
import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import { withdrawnQuestionState } from '@inzpro/domain/modules/learning-content/question-draft'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  getWrittenQuestionQueryOptions,
  getWrittenRevisionQueryOptions,
} from '@inzpro/queries/modules/written-content/queries'
import {
  SectionHeader,
  SectionHeaderActions,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { correctShare } from '../utils/revisions'
import { questionRouteApi } from '../utils/routes'
import { QuestionBoundary } from './QuestionBoundary'
import { RevisionContent, RevisionContentSkeleton } from './RevisionContent'
import { WithdrawRevision } from './WithdrawRevision'

export const PublishedSection = () => (
  <section
    aria-labelledby="question-published"
    className="app-layout-section gap-4 empty:hidden"
  >
    <QuestionBoundary fallback={null}>
      <PublishedContent />
    </QuestionBoundary>
  </section>
)

const publishedRevisionOf = ({ publishedRevisionId, state }: WrittenQuestionDetails) =>
  publishedRevisionId && {
    revisionId: publishedRevisionId,
    isWithdrawn: state === withdrawnQuestionState,
  }

const PublishedContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getWrittenQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: publishedRevisionOf,
      }}
      isDataEmpty={Predicate.isNull}
      noDataFallback={null}
    >
      {({ revisionId, isWithdrawn }) => (
        <>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle id="question-published">
                {m['content.publishedRevision']()}
              </SectionHeaderTitle>
            </SectionHeaderContent>
            {!isWithdrawn && hasPermission(session, contentPublishPermission) && (
              <SectionHeaderActions>
                <WithdrawRevision revisionId={revisionId} />
              </SectionHeaderActions>
            )}
          </SectionHeader>
          <SuspenseQueryWrapper fallback={<PublishedSkeleton />}>
            <PublishedRevision revisionId={revisionId} />
          </SuspenseQueryWrapper>
        </>
      )}
    </SuspenseQuery>
  )
}

type PublishedRevisionProps = { revisionId: QuestionRevisionId }

const PublishedRevision: React.FC<PublishedRevisionProps> = ({ revisionId }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { questionId } = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={getWrittenRevisionQueryOptions(apiHttpClient, session.user.id, {
        params: { questionId, revisionId },
      })}
      isDataEmpty={() => false}
    >
      {revision => (
        <>
          <Withdrawal revision={revision} />
          <p className="text-muted-foreground text-sm">
            {revision.answerCount === 0
              ? m['writtenContent.noAnswersYet']()
              : m['writtenContent.statistics']({
                  count: revision.answerCount,
                  share: correctShare(revision),
                })}
          </p>
          <RevisionContent revision={revision} />
        </>
      )}
    </SuspenseQuery>
  )
}

type WithdrawalProps = { revision: WrittenRevision }

const Withdrawal: React.FC<WithdrawalProps> = ({ revision }) =>
  revision.withdrawnAt && (
    <p className="text-destructive text-sm">
      {m['writtenContent.withdrawnOn']({
        date: formatTime(revision.withdrawnAt),
        reason: revision.withdrawalReason ?? '',
      })}
    </p>
  )

const PublishedSkeleton = () => (
  <>
    <Skeleton className="h-5 w-64 max-w-full" />
    <RevisionContentSkeleton />
  </>
)
