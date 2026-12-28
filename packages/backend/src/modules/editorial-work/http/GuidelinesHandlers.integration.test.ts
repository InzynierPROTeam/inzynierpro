import { expect } from '@effect/vitest'
import { contentEditPermission, contentPublishPermission } from '@inzpro/domain/common/permission'
import { staffRole } from '@inzpro/domain/common/role'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import { staffVisitor } from '~backend/testing/StaffVisitors.js'

import { guidelinesContent } from '../testing/GuidelinesSamples.js'

const editor = staffVisitor({ role: staffRole, permissions: [contentEditPermission] })
const publisher = staffVisitor({ role: staffRole, permissions: [contentPublishPermission] })

const present = <Version, Failure, Requirements>(
  current: Effect.Effect<Version | null, Failure, Requirements>,
) => Effect.map(current, version => Option.getOrThrow(Option.fromNullOr(version)))

integration('editorial guideline endpoints', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('start from the seeded version', () =>
      Effect.gen(function* () {
        const { client } = yield* editor

        const first = yield* client.EditorialGuidelines.GetGuidelinesVersion({
          params: { number: GuidelinesVersionNumber.make(1) },
        })

        expect(first.authorName).toBeNull()
        expect(first.content.doc.content.length).toBeGreaterThan(1)
      }),
    )

    it.effect('add a version that leaves the earlier one as it was', () =>
      Effect.gen(function* () {
        const { client } = yield* publisher
        const before = yield* present(client.EditorialGuidelines.GetCurrentGuidelines())

        const saved = yield* client.EditorialGuidelines.SaveEditorialGuidelines({
          payload: {
            baseNumber: before.number,
            content: guidelinesContent('Nowe zasady'),
            changeNote: 'Krócej',
          },
        })

        const current = yield* client.EditorialGuidelines.GetCurrentGuidelines()
        const history = yield* client.EditorialGuidelines.ListGuidelinesVersions({ query: {} })

        const earlier = yield* client.EditorialGuidelines.GetGuidelinesVersion({
          params: { number: before.number },
        })

        expect(saved.number).toBe(before.number + 1)
        expect(saved.authorName).not.toBeNull()
        expect(current).toEqual(saved)
        expect(earlier).toEqual(before)
        expect(history.data.slice(0, 2).map(version => version.number)).toEqual([
          saved.number,
          before.number,
        ])
        expect(history.data[0]?.changeNote).toBe('Krócej')
      }),
    )

    it.effect('refuse a save based on a replaced version', () =>
      Effect.gen(function* () {
        const { client } = yield* publisher
        const before = yield* present(client.EditorialGuidelines.GetCurrentGuidelines())

        const payload = {
          baseNumber: before.number,
          content: guidelinesContent('Zmiana'),
          changeNote: 'Zmiana',
        }

        yield* client.EditorialGuidelines.SaveEditorialGuidelines({ payload })

        const refused = yield* Effect.flip(
          client.EditorialGuidelines.SaveEditorialGuidelines({ payload }),
        )

        expect(refused._tag).toBe('GuidelinesChanged')
      }),
    )

    it.effect('let only publishers save and only the content team read', () =>
      Effect.gen(function* () {
        const reader = yield* editor
        const outsider = yield* staffVisitor({ role: staffRole, permissions: [] })
        const current = yield* present(reader.client.EditorialGuidelines.GetCurrentGuidelines())

        const save = yield* Effect.flip(
          reader.client.EditorialGuidelines.SaveEditorialGuidelines({
            payload: {
              baseNumber: current.number,
              content: guidelinesContent('Zmiana'),
              changeNote: 'Zmiana',
            },
          }),
        )

        const read = yield* Effect.flip(outsider.client.EditorialGuidelines.GetCurrentGuidelines())

        expect([save._tag, read._tag]).toEqual([
          'StaffPermissionRequired',
          'StaffPermissionRequired',
        ])
      }),
    )
  })
})
