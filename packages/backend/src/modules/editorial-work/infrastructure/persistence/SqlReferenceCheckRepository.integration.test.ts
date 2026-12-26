import { expect } from '@effect/vitest'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examRuntime } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReferenceCheckReader } from '../../application/ports/ReferenceCheckReader.js'
import { ReferenceCheckRepository } from '../../application/ports/ReferenceCheckRepository.js'
import { WorkItemRepository } from '../../application/ports/WorkItemRepository.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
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

    it.effect('locks and removes the checks with an edition on either side', () =>
      Effect.gen(function* () {
        const referenceCheckRepository = yield* ReferenceCheckRepository
        const referenceCheckReader = yield* ReferenceCheckReader
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const other = yield* ReferenceCheckFixtures.checkedQuestion
        const { fromEditionId, toEditionId } = checked.editions

        const check = yield* ReferenceCheckFixtures.openCheck(
          checked,
          yield* WorkItemFixtures.createItem('reference_check'),
        )

        const untouched = yield* ReferenceCheckFixtures.openCheck(
          other,
          yield* WorkItemFixtures.createItem('reference_check'),
        )

        expect(
          yield* referenceCheckRepository.lockActiveOfEdition(fromEditionId, ['open']),
        ).toEqual([check])
        expect(yield* referenceCheckRepository.lockActiveOfEdition(toEditionId, ['open'])).toEqual([
          check,
        ])
        expect(yield* referenceCheckRepository.lockActiveOfEdition(toEditionId, ['done'])).toEqual(
          [],
        )

        yield* referenceCheckRepository.removeOfEdition(toEditionId)

        expect(yield* referenceCheckReader.find(check.itemId)).toEqual(Option.none())
        expect(yield* referenceCheckReader.find(untouched.itemId)).toEqual(Option.some(untouched))

        yield* referenceCheckRepository.removeOfEdition(other.editions.fromEditionId)

        expect(yield* referenceCheckReader.find(untouched.itemId)).toEqual(Option.none())
      }),
    )

    it.effect('makes a second command wait for the items of the checks it locked', () =>
      Effect.gen(function* () {
        const referenceCheckRepository = yield* ReferenceCheckRepository
        const workItemRepository = yield* WorkItemRepository
        const transaction = yield* Transaction
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const id = yield* WorkItemFixtures.createItem('reference_check')
        const check = yield* ReferenceCheckFixtures.openCheck(checked, id)

        const [first] = yield* overlap(
          referenceCheckRepository.lockActive(checked.editions, ['open']),
          transaction.run(workItemRepository.lock(id)),
        )

        expect(first).toEqual([check])
      }),
    )

    it.effect('waits for the questions of the checks before taking any of their rows', () =>
      Effect.gen(function* () {
        const referenceCheckRepository = yield* ReferenceCheckRepository
        const workItemRepository = yield* WorkItemRepository
        const transaction = yield* Transaction
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const id = yield* WorkItemFixtures.createItem('reference_check')
        const check = yield* ReferenceCheckFixtures.openCheck(checked, id)
        const { questionId } = checked.question

        yield* workItemRepository.save([
          WorkItemEvent.TargetAdded({
            itemId: id,
            target: { type: 'written_question', targetId: questionId },
          }),
        ])

        const [, locked] = yield* overlap(
          workItemRepository.lockTarget(questionId),
          transaction.run(referenceCheckRepository.lockActive(checked.editions, ['open'])),
          {
            whileWaiting: transaction
              .run(workItemRepository.lock(id))
              .pipe(Effect.timeout('5 seconds')),
          },
        )

        expect(locked).toEqual([check])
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
