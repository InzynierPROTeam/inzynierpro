import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { Schema } from 'effect'
import { apiUrl, platformUrl } from '~e2e/environment'
import { runApiScript } from '~e2e/fixtures/shared/api-script'
import { signInThroughApi, uniqueEmail } from '~e2e/fixtures/shared/auth'

export const createStaffAccount = async (
  role: TeamAccess['role'],
  ...permissions: TeamMember['permissions']
) => {
  const email = uniqueEmail('staff')
  const jar = await signInThroughApi(email, platformUrl)

  const identity = Schema.decodeUnknownSync(CurrentSessionResponse)(
    await (await jar.fetch(`${apiUrl}/api/v1/identity/session`)).json(),
  )

  await runApiScript('prepare-staff', identity.user.id, role, ...permissions)

  return { email, jar }
}
