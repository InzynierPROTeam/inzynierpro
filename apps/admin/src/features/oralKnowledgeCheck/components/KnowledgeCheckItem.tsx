import type { KnowledgeCheck } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import { contentEditPermission, hasPermission } from '@inzpro/domain/common/permission'
import {
  publishedQuestionState,
  unpublishedQuestionState,
  withdrawnQuestionState,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Badge } from '@inzpro/ui/components/badge'
import { ContentProposalNotice } from '~admin/features/content/components/ContentProposalNotice'
import {
  DraftBadge,
  QuestionStateBadges,
} from '~admin/features/content/components/QuestionStateBadges'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { KnowledgeCheckActions } from './KnowledgeCheckActions'
import { KnowledgeCheckDraftEditor } from './KnowledgeCheckDraftEditor'
import { KnowledgeCheckDraftReview } from './KnowledgeCheckDraftReview'
import { KnowledgeCheckHistory } from './KnowledgeCheckHistory'
import { KnowledgeCheckRevisionContent } from './KnowledgeCheckRevisionContent'

const stateOf = ({ published }: KnowledgeCheck) => {
  if (published === null) {
    return unpublishedQuestionState
  }

  return published.withdrawnAt === null ? publishedQuestionState : withdrawnQuestionState
}

type KnowledgeCheckItemProps = { check: KnowledgeCheck }

export const KnowledgeCheckItem: React.FC<KnowledgeCheckItemProps> = ({ check }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { checkId, published, draft, toReapprove } = check

  return (
    <li
      aria-label={published?.prompt ?? draft?.prompt}
      className="flex min-w-0 flex-col gap-4 py-4"
    >
      <QuestionStateBadges state={stateOf(check)}>
        {draft && <DraftBadge />}
        {toReapprove && (
          <Badge variant="secondary">{m['knowledgeCheckContent.toReapprove']()}</Badge>
        )}
      </QuestionStateBadges>
      {published && <KnowledgeCheckRevisionContent revision={published} />}
      <KnowledgeCheckActions check={check} />
      {published && (
        <KnowledgeCheckHistory
          checkId={checkId}
          currentRevisionId={published.revisionId}
        />
      )}
      {draft && (
        <div className="flex min-w-0 flex-col gap-4">
          <h3 className="font-medium">{m['content.draft']()}</h3>
          <ContentProposalNotice revisionId={draft.revisionId} />
          {hasPermission(session, contentEditPermission) ? (
            <KnowledgeCheckDraftEditor
              key={draft.revisionId}
              checkId={checkId}
              draft={draft}
              published={published !== null}
            />
          ) : (
            <KnowledgeCheckDraftReview
              checkId={checkId}
              draft={draft}
            />
          )}
        </div>
      )}
    </li>
  )
}
