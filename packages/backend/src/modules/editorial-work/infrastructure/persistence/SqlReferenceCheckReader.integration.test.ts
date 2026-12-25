import { expect } from '@effect/vitest'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReferenceCheckReader } from '../../application/ports/ReferenceCheckReader.js'
import * as ReferenceCheckFixtures from '../../testing/ReferenceCheckFixtures.js'
import * as WorkItemFixtures from '../../testing/WorkItemFixtures.js'

integration('SqlReferenceCheckReader', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('finds the current questions whose essential basis is among the addresses', () =>
      Effect.gen(function* () {
        const referenceCheckReader = yield* ReferenceCheckReader
        const { documentId, question, address } = yield* ReferenceCheckFixtures.checkedQuestion
        const { questionKind, questionId, revisionId } = question

        expect(yield* referenceCheckReader.affected(documentId, [address])).toEqual([
          { ...question, address },
        ])
        expect(
          yield* referenceCheckReader.affected(documentId, [
            ReferenceCheckFixtures.uncheckedAddress,
          ]),
        ).toEqual([])
        expect(yield* referenceCheckReader.essentialAddresses(documentId, revisionId)).toEqual([
          address,
        ])
        expect(yield* referenceCheckReader.isRevisionCurrent(question)).toBe(true)
        expect(
          yield* referenceCheckReader.isRevisionCurrent({
            questionKind,
            questionId,
            revisionId: yield* WorkItemFixtures.uuid,
          }),
        ).toBe(false)
      }),
    )

    it.effect('knows a check of a revision once it is opened, and nothing before', () =>
      Effect.gen(function* () {
        const referenceCheckReader = yield* ReferenceCheckReader
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const identity = { ...checked.editions, ...checked.question }
        const id = yield* WorkItemFixtures.createItem('reference_check')

        expect(yield* referenceCheckReader.exists(identity)).toBe(false)
        expect(yield* referenceCheckReader.find(id)).toEqual(Option.none())

        const check = yield* ReferenceCheckFixtures.openCheck(checked, id)

        expect(yield* referenceCheckReader.exists(identity)).toBe(true)
        expect(yield* referenceCheckReader.find(id)).toEqual(Option.some(check))
        expect(yield* referenceCheckReader.decisions(checked.editions)).toEqual([])
        expect(yield* referenceCheckReader.verification(id)).toEqual(Option.none())
      }),
    )
  })
})
