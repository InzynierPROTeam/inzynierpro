import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Context, Layer, Array as Arr, DateTime, Effect, Option } from 'effect'

import { UnavailableQuestionPath } from '../domain/errors.js'
import { StaleOralDraft, UnknownOralQuestion } from '../domain/oral-draft.errors.js'
import type { EditableOralQuestion, OralDraft } from '../domain/oral-draft.model.js'
import type { LearningContentWriteError } from './errors.js'
import { OralDraftRepository } from './oral-draft.repository.js'

export class OralEditingService extends Context.Service<
  OralEditingService,
  {
    readonly lockOralQuestion: (
      questionId: OralQuestionId,
    ) => Effect.Effect<EditableOralQuestion, LearningContentWriteError | UnknownOralQuestion>
    readonly requireOpenOralDraft: (
      question: EditableOralQuestion,
      expected: OralDraft,
    ) => Effect.Effect<void, StaleOralDraft>
    readonly changeOralQuestionPaths: (input: {
      readonly question: Pick<EditableOralQuestion, 'id' | 'categoryId'>
      readonly actorId: UserId
      readonly pathIds: ReadonlyArray<QualificationPathId>
    }) => Effect.Effect<boolean, LearningContentWriteError | UnavailableQuestionPath>
  }
>()('api/modules/learning-content/OralEditingService') {
  static readonly layer = Layer.effect(
    OralEditingService,
    Effect.gen(function* () {
      const oralDraftRepository = yield* OralDraftRepository

      const lockOralQuestion = Effect.fn('OralEditingService.lockOralQuestion')(function* (
        questionId: OralQuestionId,
      ) {
        const question = yield* oralDraftRepository.lockQuestion(questionId)

        if (Option.isNone(question)) {
          return yield* new UnknownOralQuestion()
        }

        return question.value
      })

      const requireOpenOralDraft = Effect.fn('OralEditingService.requireOpenOralDraft')(function* (
        question: EditableOralQuestion,
        expected: OralDraft,
      ) {
        if (
          !Option.exists(
            question.draft,
            draft => draft.revisionId === expected.revisionId && draft.version === expected.version,
          )
        ) {
          return yield* new StaleOralDraft()
        }
      })

      const changeOralQuestionPaths = Effect.fn('OralEditingService.changeOralQuestionPaths')(
        function* ({
          question,
          actorId,
          pathIds,
        }: {
          readonly question: Pick<EditableOralQuestion, 'id' | 'categoryId'>
          readonly actorId: UserId
          readonly pathIds: ReadonlyArray<QualificationPathId>
        }) {
          const chosen = Arr.dedupe(pathIds)
          const available = yield* oralDraftRepository.pathIdsWithCategory(question.categoryId)

          if (Arr.difference(chosen, available).length > 0) {
            return yield* new UnavailableQuestionPath()
          }

          const assigned = yield* oralDraftRepository.assignedPathIds(question.id)
          const added = Arr.difference(chosen, assigned)
          const removed = Arr.difference(assigned, chosen)

          if (added.length === 0 && removed.length === 0) {
            return false
          }

          const changedAt = yield* DateTime.now

          yield* oralDraftRepository.assignPaths(question.id, question.categoryId, added)
          yield* oralDraftRepository.unassignPaths(question.id, removed)

          const paths = yield* oralDraftRepository.pathNames([...added, ...removed])

          for (const { pathId, name } of paths) {
            yield* oralDraftRepository.recordStructureChange({
              questionId: question.id,
              actorId,
              changedAt,
              kind: added.includes(pathId) ? 'path_added' : 'path_removed',
              label: name,
            })
          }

          return true
        },
      )

      return OralEditingService.of({
        lockOralQuestion,
        requireOpenOralDraft,
        changeOralQuestionPaths,
      })
    }),
  )
}
