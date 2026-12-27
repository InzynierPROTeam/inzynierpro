import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { PreparationAccess } from '~backend/modules/preparation/public.js'

import * as PathScopeRules from '../../domain/PathScopeRules.js'
import { PathScopeReader } from '../ports/PathScopeReader.js'

type Input = {
  readonly userId: UserId
  readonly pathId: QualificationPathId
}

export const execute = Effect.fn('Sources.GetPathScopeQuery.execute')(function* (input: Input) {
  const preparationAccess = yield* PreparationAccess

  yield* preparationAccess.require(input.userId, input.pathId)

  const pathScopeReader = yield* PathScopeReader
  const scope = yield* pathScopeReader.studiedBy(input.userId, input.pathId)

  return Option.match(scope, {
    onNone: () => PathScopeRules.noListStatuses,
    onSome: PathScopeRules.listStatusesOf,
  })
})
