import { expect } from '@effect/vitest'
import { DateTime, Effect, Layer, Option } from 'effect'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { overlap } from '~backend/testing/Overlap.js'
import { integration } from '~backend/testing/SharedApi.js'

import { WrittenQuestionRepository } from '../../application/ports/WrittenQuestionRepository.js'
import { adminDraftReview } from '../../domain/DraftReview.js'
import * as Editors from '../../testing/Editors.js'
import * as SqlWrittenQuestionRepository from './SqlWrittenQuestionRepository.js'

const subjects = SqlWrittenQuestionRepository.layer.pipe(Layer.provideMerge(Editors.editingRuntime))

const draftOf = Effect.fnUntraced(function* (body: string) {
  const writtenQuestionRepository = yield* WrittenQuestionRepository
  const transaction = yield* Transaction
  const { userId: authorId } = yield* Editors.editor
  const { pathId, documentId } = yield* Editors.pathWithDocument

  const draft = yield* transaction.run(
    writtenQuestionRepository.createQuestion({
      documentId,
      authorId,
      content: Editors.writtenContent(body),
      origin: 'manual',
      changeKind: 'initial',
    }),
  )

  return { ...draft, authorId, documentId, pathId }
})

integration('SqlWrittenQuestionRepository', shared => {
  shared.layer(subjects)(it => {
    it.effect('saves, publishes, copies and withdraws revisions', () =>
      Effect.gen(function* () {
        const writtenQuestionRepository = yield* WrittenQuestionRepository
        const transaction = yield* Transaction
        const draft = yield* draftOf('Pytanie w repozytorium')
        const { questionId, revisionId } = draft
        const content = Editors.writtenContent('Poprawione pytanie')

        const version = yield* transaction.run(
          writtenQuestionRepository.saveDraft(revisionId, content),
        )

        yield* writtenQuestionRepository.recordVerification(revisionId, {
          review: adminDraftReview,
          verifierId: draft.authorId,
          verifiedAt: DateTime.makeUnsafe('2026-12-01T10:00:00.000Z'),
          expertReasoning: Option.some('Uzasadnienie'),
        })

        const verified = yield* writtenQuestionRepository.lockQuestion(questionId)
        const publishable = yield* writtenQuestionRepository.publishableContent(revisionId)

        yield* transaction.run(
          writtenQuestionRepository.publishDraft({
            questionId,
            revisionId,
            changeKind: 'initial',
            substantiveRevisionId: revisionId,
          }),
        )

        const copy = yield* transaction.run(
          writtenQuestionRepository.copyRevisionToDraft({
            questionId,
            sourceRevisionId: revisionId,
            authorId: draft.authorId,
            origin: 'manual',
          }),
        )

        yield* writtenQuestionRepository.discardDraft(copy.revisionId)
        yield* writtenQuestionRepository.withdrawRevision({ revisionId, reason: 'Błąd' })

        expect(version).toBeGreaterThan(draft.version)
        expect(publishable).toEqual(Option.some({ explanation: content.explanation }))
        expect(yield* writtenQuestionRepository.publishableContent(revisionId)).toEqual(
          Option.none(),
        )
        expect(
          yield* writtenQuestionRepository.revisionPublication(questionId, revisionId),
        ).toEqual(Option.some({ published: true, withdrawn: true }))
        expect(
          yield* writtenQuestionRepository.revisionPublication(questionId, copy.revisionId),
        ).toEqual(Option.none())
        expect(yield* writtenQuestionRepository.essentialReferences(revisionId)).toEqual([])
        expect(Option.getOrThrow(verified).draft).toMatchObject(
          Option.some({ revisionId, verified: true }),
        )
        expect(
          Option.getOrThrow(yield* writtenQuestionRepository.lockQuestion(questionId)),
        ).toMatchObject({
          published: true,
          withdrawn: true,
          currentRevisionId: revisionId,
          draft: Option.none(),
        })
      }),
    )

    it.effect('assigns paths and removes only the unpublished question asked for', () =>
      Effect.gen(function* () {
        const writtenQuestionRepository = yield* WrittenQuestionRepository
        const transaction = yield* Transaction
        const removed = yield* draftOf('Pytanie do usunięcia')
        const kept = yield* draftOf('Pytanie zachowane')

        for (const { questionId, documentId, pathId, authorId } of [removed, kept]) {
          yield* writtenQuestionRepository.assignPaths(questionId, documentId, [pathId])
          yield* writtenQuestionRepository.addPathChanges({
            questionId,
            actorId: authorId,
            changedAt: DateTime.makeUnsafe('2026-12-01T10:00:00.000Z'),
            changes: [{ pathId, change: 'added' }],
          })
        }

        const available = yield* writtenQuestionRepository.pathIdsWithDocument(kept.documentId)

        yield* transaction.run(
          writtenQuestionRepository.removeUnpublishedQuestion(removed.questionId),
        )

        expect(available).toContain(kept.pathId)
        expect(yield* writtenQuestionRepository.lockQuestion(removed.questionId)).toEqual(
          Option.none(),
        )
        expect(yield* writtenQuestionRepository.assignedPathIds(kept.questionId)).toEqual([
          kept.pathId,
        ])

        yield* writtenQuestionRepository.unassignPaths(kept.questionId, [kept.pathId])

        expect(yield* writtenQuestionRepository.assignedPathIds(kept.questionId)).toEqual([])
      }),
    )

    it.effect('holds a locked question against a second change', () =>
      Effect.gen(function* () {
        const writtenQuestionRepository = yield* WrittenQuestionRepository
        const transaction = yield* Transaction
        const { questionId } = yield* draftOf('Pytanie blokowane')
        const lock = writtenQuestionRepository.lockQuestion(questionId)

        const [first, second] = yield* overlap(lock, transaction.run(lock))

        expect(second).toEqual(first)
      }),
    )
  })
})
