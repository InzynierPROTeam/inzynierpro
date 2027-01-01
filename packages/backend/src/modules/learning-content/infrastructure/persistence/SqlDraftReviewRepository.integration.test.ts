import { expect } from '@effect/vitest'
import { OauthClientKey } from '@inzpro/domain/modules/identity/connected-app'
import { DateTime, Effect, Layer, Option } from 'effect'
import { integration } from '~backend/testing/SharedApi.js'

import { DraftReviewRepository } from '../../application/ports/DraftReviewRepository.js'
import * as Editors from '../../testing/Editors.js'
import * as QuestionDrivers from '../../testing/QuestionDrivers.js'
import * as SqlDraftReviewRepository from './SqlDraftReviewRepository.js'

integration('draft claim ownership', shared => {
  shared.layer(SqlDraftReviewRepository.layer.pipe(Layer.provideMerge(Editors.editingRuntime)))(
    it => {
      it.effect('excludes another client until the claim expires', () =>
        Effect.gen(function* () {
          const draftReviewRepository = yield* DraftReviewRepository
          const { client, userId } = yield* Editors.editor
          const { documentId } = yield* Editors.pathWithDocument
          const draft = yield* QuestionDrivers.writtenDraft(client, documentId)
          const now = yield* DateTime.now
          const until = DateTime.add(now, { hours: 2 })

          const request = {
            actorId: userId,
            clientId: OauthClientKey.make('first'),
            now,
            until,
            state: 'awaiting_verification',
            revisionId: draft.revisionId,
            limit: 20,
          } as const

          const claimed = yield* draftReviewRepository.claim(request)
          const item = claimed.find(row => row.revisionId === draft.revisionId)
          expect(item).toBeDefined()

          const target = {
            ...draft,
            kind: 'written_question',
            actorId: userId,
            clientId: OauthClientKey.make('second'),
            now,
          } as const

          expect(Option.isNone(yield* draftReviewRepository.lock(target))).toBe(true)
          expect(Option.isSome(yield* draftReviewRepository.lock({ ...target, now: until }))).toBe(
            true,
          )
        }),
      )
    },
  )
})
