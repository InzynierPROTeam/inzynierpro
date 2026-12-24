import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  pathAddedStructureChange,
  pathRemovedStructureChange,
} from '@inzpro/domain/modules/learning-content/oral-question'
import {
  addedPathChange,
  removedPathChange,
} from '@inzpro/domain/modules/learning-content/question-draft'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect } from 'effect'

import * as PathAssignmentPolicy from '../domain/PathAssignmentPolicy.js'
import type { EditableOralQuestion, EditableWrittenQuestion } from '../domain/QuestionDraft.js'
import { OralQuestionRepository } from './ports/OralQuestionRepository.js'
import {
  type RecordedPathChange,
  WrittenQuestionRepository,
} from './ports/WrittenQuestionRepository.js'

export const changeWrittenQuestionPaths = Effect.fn('QuestionPaths.changeWrittenQuestionPaths')(
  function* (input: {
    readonly question: Pick<EditableWrittenQuestion, 'id' | 'documentId'>
    readonly actorId: UserId
    readonly pathIds: ReadonlyArray<QualificationPathId>
  }) {
    const writtenQuestionRepository = yield* WrittenQuestionRepository
    const { id: questionId, documentId } = input.question

    const { added, removed } = yield* PathAssignmentPolicy.pathChanges({
      chosen: input.pathIds,
      available: yield* writtenQuestionRepository.pathIdsWithDocument(documentId),
      assigned: yield* writtenQuestionRepository.assignedPathIds(questionId),
    })

    if (added.length === 0 && removed.length === 0) {
      return
    }

    yield* writtenQuestionRepository.assignPaths(questionId, documentId, added)
    yield* writtenQuestionRepository.unassignPaths(questionId, removed)
    yield* writtenQuestionRepository.addPathChanges({
      questionId,
      actorId: input.actorId,
      changedAt: yield* DateTime.now,
      changes: [
        ...added.map((pathId): RecordedPathChange => ({ pathId, change: addedPathChange })),
        ...removed.map((pathId): RecordedPathChange => ({ pathId, change: removedPathChange })),
      ],
    })
  },
)

export const changeOralQuestionPaths = Effect.fn('QuestionPaths.changeOralQuestionPaths')(
  function* (input: {
    readonly question: Pick<EditableOralQuestion, 'id' | 'categoryId'>
    readonly actorId: UserId
    readonly pathIds: ReadonlyArray<QualificationPathId>
  }) {
    const oralQuestionRepository = yield* OralQuestionRepository
    const { id: questionId, categoryId } = input.question

    const { added, removed } = yield* PathAssignmentPolicy.pathChanges({
      chosen: input.pathIds,
      available: yield* oralQuestionRepository.pathIdsWithCategory(categoryId),
      assigned: yield* oralQuestionRepository.assignedPathIds(questionId),
    })

    if (added.length === 0 && removed.length === 0) {
      return false
    }

    const changedAt = yield* DateTime.now
    yield* oralQuestionRepository.assignPaths(questionId, categoryId, added)
    yield* oralQuestionRepository.unassignPaths(questionId, removed)

    for (const { pathId, name } of yield* oralQuestionRepository.pathNames([
      ...added,
      ...removed,
    ])) {
      yield* oralQuestionRepository.addStructureChange({
        questionId,
        actorId: input.actorId,
        changedAt,
        kind: added.includes(pathId) ? pathAddedStructureChange : pathRemovedStructureChange,
        label: name,
      })
    }

    return true
  },
)
