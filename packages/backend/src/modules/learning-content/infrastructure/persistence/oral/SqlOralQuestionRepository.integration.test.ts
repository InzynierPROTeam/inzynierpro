import { expect } from '@effect/vitest'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OralQuestionRepository } from '../../../application/ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../../../application/ports/OralQuestionStructureRepository.js'
import { adminDraftReview } from '../../../domain/DraftReview.js'
import * as Editors from '../../../testing/Editors.js'
import { categoryWithDrafts } from '../../../testing/OralCategoryDrafts.js'
import * as SqlOralQuestionRepository from './SqlOralQuestionRepository.js'
import * as SqlOralQuestionStructureRepository from './SqlOralQuestionStructureRepository.js'

const subjects = Layer.merge(
  SqlOralQuestionRepository.layer,
  SqlOralQuestionStructureRepository.layer,
).pipe(Layer.provideMerge(Editors.editingRuntime))

integration('SqlOralQuestionRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('saves, publishes, copies and withdraws revisions', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
        const transaction = yield* Transaction
        const { authorId, categoryId, drafts } = yield* categoryWithDrafts(['Pytanie'])
        const { questionId, revisionId, version } = drafts[0]!

        expect(
          yield* transaction.run(oralQuestionStructureRepository.lockCategory(categoryId)),
        ).toBe(true)
        expect(
          yield* transaction.run(oralQuestionStructureRepository.lockQuestionCategory(questionId)),
        ).toBe(true)

        const saved = yield* transaction.run(
          oralQuestionRepository.saveDraft(revisionId, Editors.oralContent('Poprawione')),
        )

        yield* oralQuestionRepository.recordVerification(revisionId, {
          review: adminDraftReview,
          verifierId: authorId,
          verifiedAt: DateTime.makeUnsafe('2026-12-01T10:00:00.000Z'),
          expertReasoning: Option.some('Uzasadnienie'),
        })

        const content = yield* oralQuestionRepository.publishableContent(revisionId)

        yield* transaction.run(
          oralQuestionRepository.publishDraft({
            questionId,
            revisionId,
            changeKind: 'initial',
            substantiveRevisionId: revisionId,
          }),
        )

        const copy = yield* transaction.run(
          oralQuestionRepository.copyRevisionToDraft({
            questionId,
            sourceRevisionId: revisionId,
            authorId,
            origin: 'manual',
          }),
        )

        yield* oralQuestionRepository.discardDraft(copy.revisionId)
        yield* oralQuestionRepository.withdrawRevision({ revisionId, reason: 'Błąd' })

        expect(saved).toBeGreaterThan(version)
        expect(Option.isSome(content)).toBe(true)
        expect(yield* oralQuestionRepository.essentialReferences(revisionId)).toEqual([])
        expect(
          yield* oralQuestionRepository.revisionPublication(questionId, revisionId),
        ).toMatchObject(Option.some({ published: true, withdrawn: true }))
        expect(
          Option.getOrThrow(yield* oralQuestionRepository.lockQuestion(questionId)),
        ).toMatchObject({ published: true, withdrawn: true, draft: Option.none() })
      }),
    )

    it.effect('holds a locked question and its category against a second writer', () =>
      Effect.gen(function* () {
        const oralQuestionRepository = yield* OralQuestionRepository
        const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
        const transaction = yield* Transaction
        const { drafts } = yield* categoryWithDrafts(['Blokowane'])
        const { questionId } = drafts[0]!
        const lockQuestion = oralQuestionRepository.lockQuestion(questionId)
        const lockCategory = oralQuestionStructureRepository.lockQuestionCategory(questionId)

        const [first, second] = yield* overlap(lockQuestion, transaction.run(lockQuestion))
        const held = yield* overlap(lockCategory, transaction.run(lockCategory))

        expect(second).toEqual(first)
        expect(held).toEqual([true, true])
      }),
    )
  })
})
