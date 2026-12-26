import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { contentPublishPermission, hasPermission } from '@inzpro/domain/common/permission'
import { staffRouteApi } from '~admin/features/staff/utils'

import { RevisionContent } from './RevisionContent'
import { WithdrawalNotice } from './WithdrawalNotice'
import { WithdrawRevision } from './WithdrawRevision'

type ComparedRevisionProps = {
  revision: WrittenRevision
  changed?: React.ComponentProps<typeof RevisionContent>['changed']
}

export const ComparedRevision: React.FC<ComparedRevisionProps> = ({ revision, changed }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <div className="flex min-w-0 flex-col gap-5">
      <WithdrawalNotice revision={revision} />
      <RevisionContent
        revision={revision}
        changed={changed}
      />
      {!revision.isCurrent &&
        revision.publishedAt &&
        !revision.withdrawnAt &&
        hasPermission(session, contentPublishPermission) && (
          <div>
            <WithdrawRevision revisionId={revision.revisionId} />
          </div>
        )}
    </div>
  )
}
