import { Effect, Layer } from 'effect'
import {
  PathPermissionDenied,
  PreparationAccessService,
} from '~backend/modules/preparation/public.js'
import type { Journal } from '~backend/testing/Journal.js'

export const pathAccess = (journal: Journal, { refused = false } = {}) =>
  Layer.mock(PreparationAccessService, {
    require: (userId, pathId) =>
      journal.note(`require path ${pathId} of ${userId}`).pipe(
        Effect.andThen(
          refused
            ? Effect.fail(new PathPermissionDenied())
            : // SAFETY: the queries discard the path, they only need the check to pass.
              Effect.succeed({ userId, pathId } as never),
        ),
      ),
  })
