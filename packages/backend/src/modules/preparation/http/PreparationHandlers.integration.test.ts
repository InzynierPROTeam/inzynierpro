import { expect } from '@effect/vitest'
import { Cursor } from '@inzpro/domain/common/pagination'
import { Effect } from 'effect'
import * as Qualifications from '~backend/modules/qualifications/layers.js'
import { anonymousClient } from '~backend/modules/qualifications/testing/CatalogueVisitor.js'
import { onTestDatabase } from '~backend/testing/OnTestDatabase.js'
import { integration } from '~backend/testing/SharedApi.js'
import { signedInVisitor } from '~backend/testing/TestVisitor.js'

import * as Learners from '../testing/Learners.js'

integration('preparation endpoints', shared => {
  shared.layer(onTestDatabase(Qualifications.adapters))(it => {
    it.effect('refuse a guest', () =>
      Effect.gen(function* () {
        const client = yield* anonymousClient
        const refused = yield* Effect.flip(client.Preparation.GetPaths({ query: {} }))

        expect(refused._tag).toBe('Unauthenticated')
      }),
    )

    it.effect('give another learner nothing about a path they are not assigned', () =>
      Effect.gen(function* () {
        const owner = yield* Learners.onboardedLearner()
        const { client } = yield* signedInVisitor
        const { params } = owner

        const refusals = yield* Effect.all(
          [
            client.Preparation.GetMyChamber({ params }),
            client.Preparation.GetGoalOptions({ params, query: {} }),
            client.Preparation.GetGoalHistory({ params, query: {} }),
            client.Preparation.ArchivePath({ params }),
            client.Preparation.RestorePath({ params }),
            client.Preparation.ExtendPath({ params }),
            client.Preparation.SetDistrictChamber({
              params,
              payload: { districtChamberId: null },
            }),
            client.Preparation.ChangeGoal({
              params,
              payload: {
                examSessionId: Learners.seededSession,
                oralExamDate: null,
                expectedVersion: Learners.firstGoalVersion,
              },
            }),
          ],
          { mode: 'result' },
        )

        expect(new Set(refusals.map(Learners.tagOf))).toEqual(new Set(['PathAccessDenied']))
        expect(yield* client.Preparation.GetPath({ params })).toEqual({ path: null })
        expect((yield* owner.client.Preparation.GetPath({ params })).path?.version).toBe(1)
      }),
    )

    it.effect('answer the owner with chamber contacts and selectable sessions', () =>
      Effect.gen(function* () {
        const { client, params } = yield* Learners.onboardedLearner()
        const contacts = yield* client.Preparation.GetMyChamber({ params })
        const options = yield* client.Preparation.GetGoalOptions({ params, query: {} })

        expect(contacts.generalChamber.id).toBe(Learners.engineersChamber)
        expect(contacts.districtChamber).toBeNull()
        expect(options.data.map(session => session.id)).toContain(Learners.seededSession)
      }),
    )

    it.effect('refuse a cursor they did not issue', () =>
      Effect.gen(function* () {
        const { client } = yield* signedInVisitor

        const refused = yield* Effect.flip(
          client.Preparation.GetPaths({ query: { cursor: Cursor.make('nonsense') } }),
        )

        expect(refused._tag).toBe('InvalidRequest')
      }),
    )
  })
})
