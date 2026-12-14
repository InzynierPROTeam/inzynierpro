import type { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Option } from 'effect'
import { requireContentAccess } from '~api/modules/staff/application/staff-access.policy.js'

import { UnknownCatalogueQuestion } from '../domain/errors.js'

export const readContent = Effect.fn('ContentCatalogue.readContent')(
  <A, E, R>(userId: UserId, read: Effect.Effect<A, E, R>) =>
    requireContentAccess(userId).pipe(Effect.andThen(read)),
)

export const requireCatalogueQuestion = Effect.fn('ContentCatalogue.requireCatalogueQuestion')(
  <A>(found: Option.Option<A>) =>
    Effect.fromOption(found).pipe(Effect.mapError(() => new UnknownCatalogueQuestion())),
)
