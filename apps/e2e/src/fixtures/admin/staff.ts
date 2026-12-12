import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import { CurrentSessionResponse } from '@inzpro/api-contracts/modules/identity/responses'
import type { TeamAccess } from '@inzpro/api-contracts/modules/staff/requests'
import type { TeamMember } from '@inzpro/api-contracts/modules/staff/responses'
import { Schema } from 'effect'
import { apiUrl, platformUrl, repositoryRoot } from '~e2e/environment'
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

  await promisify(execFile)(
    'pnpm',
    [
      '--filter',
      '@inzpro/api',
      'exec',
      'tsx',
      'src/test/prepare-staff.ts',
      identity.user.id,
      role,
      ...permissions,
    ],
    { cwd: repositoryRoot, env: { ...process.env, NODE_ENV: 'test' } },
  )

  return { email, jar }
}
