import { expect } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { KnowledgeCheckRepository } from '../../application/ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../../application/ports/OralQuestionRepository.js'
import * as Editors from '../../testing/Editors.js'
import * as SqlOralQuestionRepository from './oral/SqlOralQuestionRepository.js'
import * as SqlKnowledgeCheckRepository from './SqlKnowledgeCheckRepository.js'

const subjects = Layer.merge(
  SqlKnowledgeCheckRepository.layer,
  SqlOralQuestionRepository.layer,
).pipe(Layer.provideMerge(Editors.editingRuntime))

const checkDraft = Effect.gen(function* () {
  const oralQuestionRepository = yield* OralQuestionRepository
  const knowledgeCheckRepository = yield* KnowledgeCheckRepository
  const transaction = yield* Transaction
  const { userId: authorId } = yield* Editors.editor
  const categoryId = yield* Editors.oralCategoryOn(yield* pathOf(examConfiguration))

  const question = yield* transaction.run(
    oralQuestionRepository.createQuestion({
      categoryId,
      authorId,
      content: Editors.oralContent('Pytanie ze sprawdzianem'),
      origin: 'manual',
      changeKind: 'initial',
    }),
  )

  const check = yield* transaction.run(
    knowledgeCheckRepository.createCheck({
      questionId: question.questionId,
      oralRevisionId: question.revisionId,
      authorId,
      content: Editors.knowledgeCheckContent('Stwierdzenie'),
      origin: 'manual',
    }),
  )

  return { authorId, question, check }
})

integration('SqlKnowledgeCheckRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('saves, publishes, copies and withdraws revisions', () =>
      Effect.gen(function* () {
        const knowledgeCheckRepository = yield* KnowledgeCheckRepository
        const transaction = yield* Transaction
        const { authorId, question, check } = yield* checkDraft
        const { checkId, revisionId, version } = check
        const oralRevisionId = question.revisionId

        const saved = yield* transaction.run(
          knowledgeCheckRepository.saveDraft({
            revisionId,
            oralRevisionId,
            content: Editors.knowledgeCheckContent('Poprawione stwierdzenie'),
          }),
        )

        const content = yield* knowledgeCheckRepository.publishableContent(revisionId)

        yield* transaction.run(
          knowledgeCheckRepository.publishDraft({ checkId, revisionId, oralRevisionId }),
        )

        const copy = yield* transaction.run(
          knowledgeCheckRepository.copyRevision({
            checkId,
            sourceRevisionId: revisionId,
            oralRevisionId,
            authorId,
          }),
        )

        yield* knowledgeCheckRepository.discardDraft(copy.revisionId)
        yield* knowledgeCheckRepository.withdrawRevision({ revisionId, reason: 'Błąd' })

        expect(yield* knowledgeCheckRepository.revisionPublication(checkId, revisionId)).toEqual(
          Option.some({ published: true, withdrawn: true }),
        )
        expect(
          yield* knowledgeCheckRepository.revisionPublication(checkId, copy.revisionId),
        ).toEqual(Option.none())

        expect(saved).toBeGreaterThan(version)
        expect(Option.getOrThrow(content).options).toHaveLength(2)
        expect(
          Option.getOrThrow(
            yield* knowledgeCheckRepository.lockCheck(question.questionId, checkId),
          ),
        ).toMatchObject({
          currentRevisionId: revisionId,
          published: true,
          withdrawn: true,
          draft: Option.none(),
        })
      }),
    )

    it.effect('removes only the check asked for', () =>
      Effect.gen(function* () {
        const knowledgeCheckRepository = yield* KnowledgeCheckRepository
        const transaction = yield* Transaction
        const removed = yield* checkDraft
        const kept = yield* checkDraft

        yield* transaction.run(knowledgeCheckRepository.removeCheck(removed.check.checkId))

        expect(
          yield* knowledgeCheckRepository.lockCheck(
            removed.question.questionId,
            removed.check.checkId,
          ),
        ).toEqual(Option.none())
        expect(
          Option.isSome(
            yield* knowledgeCheckRepository.lockCheck(kept.question.questionId, kept.check.checkId),
          ),
        ).toBe(true)
      }),
    )

    it.effect('holds a locked check against a second change', () =>
      Effect.gen(function* () {
        const knowledgeCheckRepository = yield* KnowledgeCheckRepository
        const transaction = yield* Transaction
        const { question, check } = yield* checkDraft
        const lock = knowledgeCheckRepository.lockCheck(question.questionId, check.checkId)

        const [first, second] = yield* overlap(lock, transaction.run(lock))

        expect(second).toEqual(first)
      }),
    )
  })
})
