import { Effect } from 'effect'
import { ChamberDataWork } from '~backend/modules/editorial-work/public.js'
import { ChamberDataAudit } from '~backend/modules/qualifications/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('ChamberDataChecks.CheckChamberDataCommand.execute')(function* () {
  const transaction = yield* Transaction
  const chamberDataAudit = yield* ChamberDataAudit
  const chamberDataWork = yield* ChamberDataWork

  yield* transaction.run(
    Effect.flatMap(chamberDataAudit.problems, problems => chamberDataWork.reconcile(problems)),
  )
})
