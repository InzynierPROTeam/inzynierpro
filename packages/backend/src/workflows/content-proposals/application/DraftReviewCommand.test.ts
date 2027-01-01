import { it, expect } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Layer, Effect, Option } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as DraftReviewCommand from './DraftReviewCommand.js'

it.effect('checks the verification grant before recording a failure', () =>
  Effect.gen(function* () {
    const records = fix.makeRecorder()
    const clientId = OauthClientKey.make('client')

    const refusal = yield* Effect.flip(
      DraftReviewCommand.execute({
        target: {
          actorId: fix.actorId,
          clientId,
          kind: 'written_question',
          questionId: fix.writtenId,
          revisionId: fix.writtenDraftId,
          version: fix.version,
        },
        review: {
          origin: 'mcp',
          clientId: Option.some(clientId),
          guidelinesVersions: [],
          reasons: ['Incomplete.'],
          quotes: [],
          noChecksReason: Option.none(),
        },
      }).pipe(
        Effect.provide(
          Layer.merge(records.staff({ refused: true }), Layer.mock(DraftReviewService)({})),
        ),
      ),
    )

    expect(refusal._tag).toBe('StaffPermissionMissing')
  }),
)
