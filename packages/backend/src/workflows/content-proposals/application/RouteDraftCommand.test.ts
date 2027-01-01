import { it, expect } from '@effect/vitest'
import { contentEditPermission, contentVerifyPermission } from '@inzpro/domain/common/permission'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import {
  awaitingVerification,
  verificationFailed,
} from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Layer } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { StaffAccess } from '~backend/modules/staff/public.js'

import * as RouteDraftCommand from './RouteDraftCommand.js'

it.effect.each([
  { state: awaitingVerification, permission: contentVerifyPermission },
  { state: verificationFailed, permission: contentEditPermission },
] as const)('requires the permission of the $state queue', ({ state, permission }) => {
  const records = fix.makeRecorder()

  return Effect.gen(function* () {
    yield* RouteDraftCommand.execute({
      actorId: fix.actorId,
      clientId: OauthClientKey.make('client'),
      kind: 'written_question',
      questionId: fix.writtenId,
      revisionId: fix.writtenDraftId,
      version: fix.version,
      state,
      action: 'needs_review',
      reason: 'Brak źródła.',
    })

    expect(records.entries).toEqual(['begin', permission, 'route', 'commit'])
  }).pipe(
    Effect.provide(
      Layer.mergeAll(
        records.staff(),
        Layer.mock(StaffAccess)({ require: (_, required) => records.note(required) }),
        Layer.mock(DraftReviewService)({ route: records.answers('route', true) }),
      ),
    ),
  )
})
