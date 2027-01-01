import { it, expect } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Layer, Effect } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as CorrectDraftCommand from './CorrectDraftCommand.js'

it.effect('checks the editing grant before saving corrections', () =>
  Effect.gen(function* () {
    const records = fix.makeRecorder()
    const clientId = OauthClientKey.make('client')

    const refusal = yield* Effect.flip(
      CorrectDraftCommand.execute({
        target: {
          actorId: fix.actorId,
          guidelinesVersions: [],
          clientId,
          kind: 'written_question',
          questionId: fix.writtenId,
          revisionId: fix.writtenDraftId,
          version: fix.version,
        },
        content: {
          body: 'Poprawka',
          answers: ['A', 'B', 'C'].map((text, index) => ({ text, isCorrect: index === 0 })),
          explanation: fix.explanation,
          references: [],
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
