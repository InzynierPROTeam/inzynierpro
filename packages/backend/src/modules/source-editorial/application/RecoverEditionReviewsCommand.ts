import { Effect, Option } from 'effect'
import { Transaction } from '~backend/database/Transaction.js'
import { EditionReviewWork } from '~backend/modules/editorial-work/public.js'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { UnreviewedBuildRepository } from './ports/UnreviewedBuildRepository.js'

export const execute = Effect.fn('RecoverEditionReviewsCommand.execute')(function* () {
  const transaction = yield* Transaction
  const editionReviewWork = yield* EditionReviewWork
  const unreviewedBuildRepository = yield* UnreviewedBuildRepository

  const recoverBuild = Effect.gen(function* () {
    const build = yield* unreviewedBuildRepository.lockNext

    if (Option.isNone(build)) {
      return false
    }

    const { buildId, editionId, isPublished } = build.value

    yield* editionReviewWork.register(editionId, buildId, isPublished)

    return true
  })

  while (yield* transaction.run(recoverBuild)) {
    yield* Effect.yieldNow
  }
}, InfrastructureError.wrap('RecoverEditionReviewsCommand'))
