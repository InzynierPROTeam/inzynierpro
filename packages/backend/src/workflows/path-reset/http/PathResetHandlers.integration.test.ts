import { expect } from '@effect/vitest'
import { ResetPathPayload } from '@inzpro/api-contracts/modules/path-reset/requests'
import { pathResetConfirmation } from '@inzpro/domain/modules/path-reset/path-reset'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { Effect } from 'effect'
import { examConfiguration, examRuntime, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { anonymousClient, signedInVisitor } from '~backend/testing/TestVisitor.js'

const firstVersion = UserQualificationPathVersion.make(1)

const tagOf = <A, E extends { readonly _tag: string }, R>(operation: Effect.Effect<A, E, R>) =>
  Effect.map(Effect.flip(operation), ({ _tag }) => _tag)

const payload: ResetPathPayload = {
  confirmation: pathResetConfirmation,
  expectedVersion: firstVersion,
}

const request = Effect.map(pathOf(examConfiguration), pathId => ({
  params: { qualificationPathId: pathId },
  payload,
}))

integration('the path reset endpoint', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('refuses a visitor who is not signed in', () =>
      Effect.gen(function* () {
        const { PathReset } = yield* anonymousClient

        expect(yield* tagOf(PathReset.ResetPath(yield* request))).toBe('Unauthenticated')
      }),
    )

    it.effect('denies a path without an assignment', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor

        expect(yield* tagOf(client.PathReset.ResetPath(yield* request))).toBe('PathAccessDenied')
      }),
    )

    it.effect('refuses a reset without the typed confirmation', () =>
      Effect.gen(function* () {
        const { client, jar, baseUrl } = yield* signedInVisitor
        const { params } = yield* request

        yield* client.Preparation.CompleteOnboarding({ payload: examConfiguration })

        const response = yield* Effect.promise(() =>
          jar.fetch(new URL(`/api/v1/path-reset/paths/${params.qualificationPathId}`, baseUrl), {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ confirmation: 'reset', expectedVersion: firstVersion }),
          }),
        )

        const { path } = yield* client.Preparation.GetPath({ params })

        expect(response.status).toBe(400)
        expect(path!.version).toBe(firstVersion)
      }),
    )
  })
})
