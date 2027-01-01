import { it, expect } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { Effect, Layer, Option } from 'effect'
import { DraftReviewService } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as ImageRequestCommand from './ImageRequestCommand.js'

it.effect(
  'holds the field lock through proposal creation and commits each independent decision separately',
  () =>
    Effect.gen(function* () {
      const journal = makeJournal()

      const services = Layer.mergeAll(
        journal.transaction,
        Layer.mock(StaffChanges)({ record: ({ operation }) => journal.note(operation) }),
        Layer.mock(DraftReviewService)({
          requestImage: () => journal.note('request').pipe(Effect.andThen(Effect.succeedNone)),
          reviewImage: ({ status }) =>
            journal.note(status).pipe(
              Effect.as(
                Option.some({
                  id: fix.writtenDraftId,
                  status,
                  proposal: {
                    questionId: fix.writtenId,
                    field: 'explanation',
                    placement: 'end',
                    kind: 'illustration',
                    reason: 'comparison',
                    description: 'Comparison',
                    prompt: 'Compare.',
                  },
                  decisionReason: Option.some('Replaced.'),
                  assetId: Option.none(),
                  draftId: Option.none(),
                }),
              ),
            ),
        }),
      )

      yield* ImageRequestCommand.execute({
        actorId: fix.actorId,
        clientId: OauthClientKey.make('editor'),
        proposal: {
          questionId: fix.writtenId,
          field: 'explanation',
          placement: 'end',
          kind: 'illustration',
          reason: 'comparison',
          description: 'Comparison',
          prompt: 'Compare.',
        },
      }).pipe(Effect.provide(services))
      yield* ImageRequestCommand.execute({
        actorId: fix.actorId,
        id: fix.writtenDraftId,
        status: 'cancelled',
        reason: 'Replaced.',
      }).pipe(Effect.provide(services))
      expect(journal.entries).toEqual([
        'begin',
        'request',
        'commit',
        'begin',
        'cancelled',
        'decide_image_request',
        'commit',
      ])
    }),
)
