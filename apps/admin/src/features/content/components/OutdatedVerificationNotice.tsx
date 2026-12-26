import { Alert, AlertDescription } from '@inzpro/ui/components/alert'
import { m } from '~admin/paraglide/messages.js'

import { isVerificationOutdated } from '../utils/verification'

type OutdatedVerificationNoticeProps = {
  revision: Parameters<typeof isVerificationOutdated>[0]
}

export const OutdatedVerificationNotice: React.FC<OutdatedVerificationNoticeProps> = ({
  revision,
}) =>
  isVerificationOutdated(revision) && (
    <Alert>
      <AlertDescription>{m['content.verificationOutdated']()}</AlertDescription>
    </Alert>
  )
