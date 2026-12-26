import type { WrittenRevision } from '@inzpro/api-contracts/modules/written-content/responses'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

type WithdrawalNoticeProps = { revision: WrittenRevision }

export const WithdrawalNotice: React.FC<WithdrawalNoticeProps> = ({ revision }) =>
  revision.withdrawnAt && (
    <p className="text-destructive text-sm">
      {m['writtenContent.withdrawnOn']({
        date: formatTime(revision.withdrawnAt),
        reason: revision.withdrawalReason ?? '',
      })}
    </p>
  )
