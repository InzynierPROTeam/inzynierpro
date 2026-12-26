import { Permission } from '@inzpro/domain/common/permission'
import { TeamRole } from '@inzpro/domain/common/role'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Schema } from 'effect'
import * as StaffAccessSaving from '~backend/modules/staff/application/StaffAccessSaving.js'
import { AccessActor } from '~backend/modules/staff/domain/AccessChange.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { runFixture } from '~backend/testing/RunFixture.js'

const [userId, role, ...permissions] = Schema.decodeUnknownSync(
  Schema.TupleWithRest(Schema.Tuple([UserId, TeamRole]), [Permission]),
)(process.argv.slice(2))

await runFixture(
  Effect.gen(function* () {
    const transaction = yield* Transaction

    yield* transaction.run(
      StaffAccessSaving.save({
        userId,
        access: { role, permissions },
        actor: AccessActor.Seed(),
      }),
    )
  }),
)
