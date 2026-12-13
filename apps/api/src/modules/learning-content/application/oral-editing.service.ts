import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, DateTime, Effect, Option } from 'effect'

import { UnavailableQuestionPath } from '../domain/errors.js'
import { StaleOralDraft, UnknownOralQuestion } from '../domain/oral-draft.errors.js'
import type { EditableOralQuestion, OralDraft } from '../domain/oral-draft.model.js'
import { OralDraftRepository } from './oral-draft.repository.js'

export const lockOralQuestion = Effect.fn('LearningContent.lockOralQuestion')(function* (
  questionId: OralQuestionId,
) {
  const oralDraftRepository = yield* OralDraftRepository
  const question = yield* oralDraftRepository.lockQuestion(questionId)

  if (Option.isNone(question)) {
    return yield* new UnknownOralQuestion()
  }

  return question.value
})

export const requireOpenOralDraft = Effect.fn('LearningContent.requireOpenOralDraft')(function* (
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

export const changeOralQuestionPaths = Effect.fn('LearningContent.changeOralQuestionPaths')(
  function* ({
    question,
    actorId,
    pathIds,
  }: {
    readonly question: Pick<EditableOralQuestion, 'id' | 'categoryId'>
    readonly actorId: UserId
    readonly pathIds: ReadonlyArray<QualificationPathId>
  }) {
    const oralDraftRepository = yield* OralDraftRepository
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
