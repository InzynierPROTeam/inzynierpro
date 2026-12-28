import type { KnowledgeCheck } from '@inzpro/api-contracts/modules/knowledge-check-content/responses'
import {
  contentEditPermission,
  contentPublishPermission,
  hasPermission,
} from '@inzpro/domain/common/permission'
import { staffRouteApi } from '~admin/features/staff/utils'
import { m } from '~admin/paraglide/messages.js'

import { OpenKnowledgeCheckDraftButton } from './OpenKnowledgeCheckDraftButton'
import { ReapproveKnowledgeCheck } from './ReapproveKnowledgeCheck'
import { WithdrawKnowledgeCheck } from './WithdrawKnowledgeCheck'

type KnowledgeCheckActionsProps = { check: KnowledgeCheck }

export const KnowledgeCheckActions: React.FC<KnowledgeCheckActionsProps> = ({ check }) => {
  const { session } = staffRouteApi.useRouteContext()
  const { checkId, published, draft, toReapprove } = check
  const canPublish = hasPermission(session, contentPublishPermission)

  return (
    <div className="flex flex-wrap gap-2 empty:hidden">
      {published && toReapprove && !draft && canPublish && (
        <ReapproveKnowledgeCheck
          checkId={checkId}
          revisionId={published.revisionId}
        />
      )}
      {!draft && hasPermission(session, contentEditPermission) && (
        <OpenKnowledgeCheckDraftButton checkId={checkId} />
      )}
      {published && published.withdrawnAt === null && canPublish && (
        <WithdrawKnowledgeCheck
          checkId={checkId}
          revisionId={published.revisionId}
          title={m['knowledgeCheckContent.withdrawTitle']()}
          description={m['knowledgeCheckContent.withdrawDescription']()}
        />
      )}
    </div>
  )
}
