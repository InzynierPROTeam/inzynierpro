import { type UserId } from '@inzpro/domain/modules/identity/user'
import {
  addedPathChange,
  removedPathChange,
} from '@inzpro/domain/modules/learning-content/question-draft'
import {
  type QuestionRevisionId,
  type WrittenQuestionId,
} from '@inzpro/domain/modules/learning-content/written-question'
import { type QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, Array as Arr, DateTime, Effect, Option } from 'effect'

import { UnavailableQuestionPath } from '../domain/errors.js'
import { StaleWrittenDraft, UnknownWrittenQuestion } from '../domain/written-draft.errors.js'
import { type EditableWrittenQuestion, type WrittenDraft } from '../domain/written-draft.model.js'
import type { LearningContentWriteError } from './errors.js'
import { type RecordedPathChange, WrittenDraftRepository } from './written-draft.repository.js'

export class WrittenEditingService extends Context.Service<
  WrittenEditingService,
  {
    readonly lockWrittenQuestion: (
      questionId: WrittenQuestionId,
    ) => Effect.Effect<EditableWrittenQuestion, LearningContentWriteError | UnknownWrittenQuestion>
    readonly requireOpenWrittenDraft: (
      question: EditableWrittenQuestion,
      expected: {
        readonly revisionId: QuestionRevisionId
        readonly version: WrittenDraft['version']
      },
    ) => Effect.Effect<void, StaleWrittenDraft>
    readonly changeWrittenQuestionPaths: (change: {
      readonly question: Pick<EditableWrittenQuestion, 'id' | 'documentId'>
      readonly actorId: UserId
      readonly pathIds: ReadonlyArray<QualificationPathId>
    }) => Effect.Effect<void, LearningContentWriteError | UnavailableQuestionPath>
  }
>()('api/modules/learning-content/WrittenEditingService') {
  static readonly layer = Layer.effect(
    WrittenEditingService,
    Effect.gen(function* () {
      const writtenDraftRepository = yield* WrittenDraftRepository

      const lockWrittenQuestion = Effect.fn('WrittenEditingService.lockWrittenQuestion')(function* (
        questionId: WrittenQuestionId,
      ) {
        const question = yield* writtenDraftRepository.lockQuestion(questionId)

        if (Option.isNone(question)) {
          return yield* new UnknownWrittenQuestion()
        }

        return question.value
      })

      const requireOpenWrittenDraft = Effect.fn('WrittenEditingService.requireOpenWrittenDraft')(
        function* (
          question: EditableWrittenQuestion,
          expected: {
            readonly revisionId: QuestionRevisionId
            readonly version: WrittenDraft['version']
          },
        ) {
          const isOpenDraft = Option.exists(
            question.draft,
            draft => draft.revisionId === expected.revisionId && draft.version === expected.version,
          )

          if (!isOpenDraft) {
            return yield* new StaleWrittenDraft()
          }
        },
      )

      const changeWrittenQuestionPaths = Effect.fn(
        'WrittenEditingService.changeWrittenQuestionPaths',
      )(function* (change: {
        readonly question: Pick<EditableWrittenQuestion, 'id' | 'documentId'>
        readonly actorId: UserId
        readonly pathIds: ReadonlyArray<QualificationPathId>
      }) {
        const { id: questionId, documentId } = change.question
        const chosen = Arr.dedupe(change.pathIds)
        const available = yield* writtenDraftRepository.pathIdsWithDocument(documentId)

        if (Arr.difference(chosen, available).length > 0) {
          return yield* new UnavailableQuestionPath()
        }

        const assigned = yield* writtenDraftRepository.assignedPathIds(questionId)
        const added = Arr.difference(chosen, assigned)
        const removed = Arr.difference(assigned, chosen)

        if (added.length === 0 && removed.length === 0) {
          return
        }

        yield* writtenDraftRepository.assignPaths(questionId, documentId, added)
        yield* writtenDraftRepository.unassignPaths(questionId, removed)
        yield* writtenDraftRepository.recordPathChanges({
          questionId,
          actorId: change.actorId,
          changedAt: yield* DateTime.now,
          changes: [
            ...added.map((pathId): RecordedPathChange => ({ pathId, change: addedPathChange })),
            ...removed.map((pathId): RecordedPathChange => ({ pathId, change: removedPathChange })),
          ],
        })
      })

      return WrittenEditingService.of({
        lockWrittenQuestion,
        requireOpenWrittenDraft,
        changeWrittenQuestionPaths,
      })
    }),
  )
}
