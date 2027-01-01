import { it, expect } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { DateTime, Layer, Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as ClaimDraftsCommand from './ClaimDraftsCommand.js'

it.effect('claims a correction for two hours', () =>
  Effect.gen(function* () {
    const records = fix.makeRecorder()

    yield* ClaimDraftsCommand.execute({
      actorId: fix.actorId,
      clientId: OauthClientKey.make('client'),
      state: 'verification_failed',
      limit: 1,
    }).pipe(
      Effect.provide(
        Layer.merge(
          records.staff(),
          Layer.mock(DraftReviewService)({
            claim: ({ now, until }) =>
              Effect.sync(() => {
                expect(DateTime.formatIso(until)).toBe(
                  DateTime.formatIso(DateTime.add(now, { minutes: 120 })),
                )

                return []
              }),
          }),
        ),
      ),
    )
  }),
)
