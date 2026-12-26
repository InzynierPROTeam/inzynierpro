import { expect } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { VerificationReasoning } from '@inzpro/domain/modules/learning-content/question-draft'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'
import { examRuntime, publishExamRevision } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { ReferenceCheckReader } from '../../application/ports/ReferenceCheckReader.js'
import { ReferenceCheckRepository } from '../../application/ports/ReferenceCheckRepository.js'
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

        yield* publishExamRevision(WrittenQuestionId.make(questionId), substantiveChange)

        expect(yield* referenceCheckReader.affected(documentId, [address])).toEqual([])
      }),
    )

    it.effect('knows a check of a revision once it is opened, and nothing before', () =>
      Effect.gen(function* () {
        const referenceCheckReader = yield* ReferenceCheckReader
        const referenceCheckRepository = yield* ReferenceCheckRepository
        const { userId } = yield* WorkItemFixtures.handlerVisitor
        const checked = yield* ReferenceCheckFixtures.checkedQuestion
        const identity = { ...checked.editions, ...checked.question }
        const id = yield* WorkItemFixtures.createItem('reference_check')

        expect(yield* referenceCheckReader.exists(identity)).toBe(false)
        expect(yield* referenceCheckReader.find(id)).toEqual(Option.none())

        const { fromEditionId, toEditionId } = checked.editions

        expect(yield* referenceCheckReader.refersToEdition(fromEditionId)).toBe(false)

        const check = yield* ReferenceCheckFixtures.openCheck(checked, id)

        expect(yield* referenceCheckReader.refersToEdition(fromEditionId)).toBe(true)
        expect(yield* referenceCheckReader.refersToEdition(toEditionId)).toBe(true)
        expect(
          yield* referenceCheckReader.refersToEdition(
            DocumentEditionId.make(yield* WorkItemFixtures.uuid),
          ),
        ).toBe(false)

        expect(yield* referenceCheckReader.exists(identity)).toBe(true)
        expect(yield* referenceCheckReader.find(id)).toEqual(Option.some(check))
        expect(
          yield* referenceCheckReader.exists({
            ...identity,
            revisionId: yield* WorkItemFixtures.uuid,
          }),
        ).toBe(false)
        expect(yield* referenceCheckReader.decisions(checked.editions)).toEqual([])
        expect(yield* referenceCheckReader.verification(id)).toEqual(Option.none())

        yield* referenceCheckRepository.addDecision(
          check,
          checked.fragment,
          userId,
          VerificationReasoning.make('Bez wpływu.'),
        )

        const fromAnotherEdition = {
          ...checked.editions,
          fromEditionId: DocumentEditionId.make(yield* WorkItemFixtures.uuid),
        }

        expect(yield* referenceCheckReader.exists({ ...identity, ...fromAnotherEdition })).toBe(
          false,
        )
        expect(yield* referenceCheckReader.decisions(fromAnotherEdition)).toEqual([])
        expect(yield* referenceCheckReader.decisions(checked.editions)).toHaveLength(1)
        expect(
          yield* referenceCheckReader.decisions({
            ...checked.editions,
            toEditionId: DocumentEditionId.make(yield* WorkItemFixtures.uuid),
          }),
        ).toEqual([])
      }),
    )
  })
})
