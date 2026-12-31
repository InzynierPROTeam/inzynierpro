import { Effect } from 'effect'
import { RegionalLinks } from '~backend/modules/learning-content/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

export const execute = Effect.fn('ContentProposals.AddRegionalLinkCommand.execute')(function* (
  input: Parameters<RegionalLinks['Service']['add']>[0],
) {
  return yield* (yield* Transaction).run((yield* RegionalLinks).add(input))
})
