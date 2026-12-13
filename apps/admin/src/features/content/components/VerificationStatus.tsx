import type { WrittenRevisionVerification } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { m } from '~admin/paraglide/messages.js'
import { formatTime } from '~admin/utils/format-time'

import { authorName } from '../utils/labels'

type VerificationStatusProps = { verification: WrittenRevisionVerification | null }

export const VerificationStatus: React.FC<VerificationStatusProps> = ({ verification }) =>
  verification ? (
    <div className="flex min-w-0 flex-col gap-1 text-sm [overflow-wrap:anywhere]">
      <span className="text-success font-medium">
        {m['content.verifiedBy']({
          date: formatTime(verification.verifiedAt),
          name: authorName(verification.verifierName),
        })}
      </span>
      {verification.expertReasoning && (
        <span className="text-muted-foreground">
          {m['content.expertVerification']({ reasoning: verification.expertReasoning })}
        </span>
      )}
    </div>
  ) : (
    <span className="text-muted-foreground text-sm">{m['content.notVerified']()}</span>
  )
