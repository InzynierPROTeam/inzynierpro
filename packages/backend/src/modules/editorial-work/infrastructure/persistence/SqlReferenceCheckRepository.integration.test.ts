import { expect } from '@effect/vitest'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Option } from 'effect'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReferenceCheckReader } from '../../application/ports/ReferenceCheckReader.js'
import { ReferenceCheckRepository } from '../../application/ports/ReferenceCheckRepository.js'
import * as ReferenceCheckFixtures from '../../testing/ReferenceCheckFixtures.js'
import * as WorkItemFixtures from '../../testing/WorkItemFixtures.js'

const reasoning = VerificationReasoning.make('Odpowiedź pozostaje poprawna.')

integration('SqlReferenceCheckRepository', shared => {
  shared.layer(examRuntime)(it => {
    it.effect('locks the checks of an edition pair whose items are in the named statuses', () =>
      Effect.gen(function* () {
        const referenceCheckRepository = yield* ReferenceCheckRepository
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const other = yield* ReferenceCheckFixtures.checkedQuestion

        const open = yield* ReferenceCheckFixtures.openCheck(
          checked,
          yield* WorkItemFixtures.createItem('reference_check'),
        )

        yield* ReferenceCheckFixtures.openCheck(
          other,
          yield* WorkItemFixtures.createItem('reference_check'),
        )

        expect(yield* referenceCheckRepository.lockActive(checked.editions, ['open'])).toEqual([
          open,
        ])
        expect(yield* referenceCheckRepository.lockActive(checked.editions, ['done'])).toEqual([])
      }),
    )

    it.effect('keeps changed fragments, decisions and the verification of a check', () =>
      Effect.gen(function* () {
        const referenceCheckRepository = yield* ReferenceCheckRepository
        const referenceCheckReader = yield* ReferenceCheckReader
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const id = yield* WorkItemFixtures.createItem('reference_check')
        const check = yield* ReferenceCheckFixtures.openCheck(checked, id)
        const removed = { ...checked.fragment, afterAddress: Option.none() }
        const changed = { ...check, fragments: [removed] }

        yield* referenceCheckRepository.updateFragments(changed)
        yield* referenceCheckRepository.addDecision(changed, removed, userId, reasoning)
        yield* referenceCheckRepository.addVerification(check.itemId, userId, reasoning)

        expect(yield* referenceCheckReader.find(check.itemId)).toEqual(Option.some(changed))
        expect(yield* referenceCheckReader.decisions(checked.editions)).toMatchObject([
          { ...removed, itemId: check.itemId, reasoning },
        ])
        expect(yield* referenceCheckReader.verification(check.itemId)).toEqual(
          Option.some(reasoning),
        )
      }),
    )
  })
})
