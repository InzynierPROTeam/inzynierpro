import type { WrittenQuestionDetails } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  getWrittenQuestionQueryOptions,
  getWrittenRevisionQueryOptions,
} from '@inzpro/queries/modules/written-content/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { ContentProposalNotice } from '~admin/features/content/components/ContentProposalNotice'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { questionRouteApi } from '../utils/routes'
import { DraftEditor, DraftEditorSkeleton } from './DraftEditor'
import { DraftReview, DraftReviewSkeleton } from './DraftReview'
import { QuestionBoundary } from './QuestionBoundary'

export const DraftSection = () => (
  <section
    aria-labelledby="question-draft"
    className="app-layout-section gap-4 empty:hidden"
  >
    <QuestionBoundary fallback={null}>
      <DraftContent />
    </QuestionBoundary>
  </section>
)

const draftOf = ({ draft, publishedRevisionId, document }: WrittenQuestionDetails) =>
  draft && {
    revisionId: draft.revisionId,
    documentId: document.id,
    publishedRevisionId,
  }

const DraftContent = () => {
  const { session } = staffRouteApi.useRouteContext()
  const params = questionRouteApi.useParams()

  return (
    <SuspenseQuery
      options={{
        ...getWrittenQuestionQueryOptions(apiHttpClient, session.user.id, { params }),
        select: draftOf,
      }}
      isDataEmpty={Predicate.isNull}
      noDataFallback={null}
    >
      {({ revisionId, documentId, publishedRevisionId }) => (
        <>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle id="question-draft">{m['content.draft']()}</SectionHeaderTitle>
              <SectionHeaderDescription>
                {publishedRevisionId
                  ? m['writtenContent.draftOfPublished']()
                  : m['writtenContent.draftOfNew']()}
              </SectionHeaderDescription>
            </SectionHeaderContent>
          </SectionHeader>
          <SuspenseQueryWrapper
            fallback={
              hasPermission(session, contentEditPermission) ? (
                <DraftEditorSkeleton />
              ) : (
                <DraftReviewSkeleton />
              )
            }
          >
            <DraftRevision
              revisionId={revisionId}
              documentId={documentId}
              publishedRevisionId={publishedRevisionId}
              discardWarning={
                publishedRevisionId
                  ? m['content.discardDescription']()
                  : m['content.discardNewDescription']()
              }
            />
          </SuspenseQueryWrapper>
        </>
      )}
    </SuspenseQuery>
  )
}

type DraftRevisionProps = {
  revisionId: QuestionRevisionId
  documentId: ReferenceDocumentId
  publishedRevisionId: QuestionRevisionId | null
  discardWarning: string
}

const DraftRevision: React.FC<DraftRevisionProps> = ({
  revisionId,
  documentId,
  publishedRevisionId,
  discardWarning,
}) => {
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
          <ContentProposalNotice revisionId={revision.revisionId} />
          {hasPermission(session, contentEditPermission) ? (
            <DraftEditor
              key={revision.revisionId}
              revision={revision}
              documentId={documentId}
              publishedRevisionId={publishedRevisionId}
              discardWarning={discardWarning}
            />
          ) : (
            <DraftReview
              revision={revision}
              publishedRevisionId={publishedRevisionId}
            />
          )}
        </>
      )}
    </SuspenseQuery>
  )
}
