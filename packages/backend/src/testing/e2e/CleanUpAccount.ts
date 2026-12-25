import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'
import { runFixture } from '~backend/testing/legacy/RunFixture.js'
import * as CleanUpAccountCommand from '~backend/workflows/account-deletion/application/CleanUpAccountCommand.js'

const userId = Schema.decodeUnknownSync(UserId)(process.argv[2])

await runFixture(CleanUpAccountCommand.execute(userId))
