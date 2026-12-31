import { Effect } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import { RegionalLinks } from './RegionalLinks.js'

export const execute = Effect.fn('LearningContent.AddOralRegionalLinkCommand.execute')(function* (
  input: Parameters<RegionalLinks['Service']['add']>[0],
) {
  return yield* (yield* Transaction).run((yield* RegionalLinks).add(input))
})
