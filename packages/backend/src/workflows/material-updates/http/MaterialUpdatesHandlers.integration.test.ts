import { expect } from '@effect/vitest'
import { Cursor } from '@inzpro/domain/common/pagination'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { Effect } from 'effect'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const materialUpdateId = MaterialUpdateId.make('0190a000-0000-7000-8000-000000000001')

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

const request = Effect.map(pathOf(examConfiguration), qualificationPathId => ({
  params: { qualificationPathId, materialUpdateId },
  query: {},
}))

const onboarded = Effect.gen(function* () {
  const { client } = yield* signedInVisitor

  yield* client.Preparation.CompleteOnboarding({
    payload: { ...examConfiguration, accessScope: 'both' },
  })

  return client
})

integration('the material update endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuse a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const { MaterialUpdates } = yield* anonymousClient
        const asked = yield* request

        expect(yield* tagOf(MaterialUpdates.GetChangedWrittenQuestions(asked))).toBe(
          'Unauthenticated',
        )
        expect(yield* tagOf(MaterialUpdates.GetChangedOralQuestions(asked))).toBe('Unauthenticated')
      }),
    )

    it.effect('deny a path without an assignment', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor
        const asked = yield* request

        expect(yield* tagOf(client.MaterialUpdates.GetChangedWrittenQuestions(asked))).toBe(
          'PathAccessDenied',
        )
        expect(yield* tagOf(client.MaterialUpdates.GetChangedOralQuestions(asked))).toBe(
          'PathAccessDenied',
        )
      }),
    )

    it.effect('report an unknown update as not found', () =>
      Effect.gen(function* () {
        const { MaterialUpdates } = yield* onboarded
        const asked = { ...(yield* request), query: { cursor: Cursor.make('nonsense') } }

        expect(yield* tagOf(MaterialUpdates.GetChangedWrittenQuestions(asked))).toBe(
          'MaterialUpdateNotFound',
        )
        expect(yield* tagOf(MaterialUpdates.GetChangedOralQuestions(asked))).toBe(
          'MaterialUpdateNotFound',
        )
      }),
    )
  })
})
