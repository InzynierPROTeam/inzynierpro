import type { WrittenQuestionDetails } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { QuestionRevisionId } from '@inzpro/domain/modules/learning-content/written-question'
import {
  getWrittenQuestionQueryOptions,
  getWrittenRevisionQueryOptions,
} from '@inzpro/queries/modules/content-catalogue/queries'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderDescription,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { Predicate } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { questionRouteApi } from '../utils/routes'
import { DraftEditor, DraftEditorSkeleton } from './DraftEditor'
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

const draftOf = ({ draft, publishedRevisionId }: WrittenQuestionDetails) =>
  draft && { revisionId: draft.revisionId, published: publishedRevisionId !== null }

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
      {({ revisionId, published }) => (
        <>
          <SectionHeader>
            <SectionHeaderContent>
              <SectionHeaderTitle id="question-draft">{m['content.draft']()}</SectionHeaderTitle>
              <SectionHeaderDescription>
                {published ? m['content.draftOfPublished']() : m['content.draftOfNew']()}
              </SectionHeaderDescription>
            </SectionHeaderContent>
          </SectionHeader>
          <SuspenseQueryWrapper fallback={<DraftEditorSkeleton />}>
            <DraftRevision
              revisionId={revisionId}
              discardWarning={
                published ? m['content.discardDescription']() : m['content.discardNewDescription']()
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
  discardWarning: string
}

const DraftRevision: React.FC<DraftRevisionProps> = ({ revisionId, discardWarning }) => {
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
        <DraftEditor
          key={revision.revisionId}
          revision={revision}
          discardWarning={discardWarning}
        />
      )}
    </SuspenseQuery>
  )
}
