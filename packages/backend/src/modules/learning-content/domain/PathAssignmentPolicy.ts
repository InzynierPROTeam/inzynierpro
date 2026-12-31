import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Array as Arr, Effect } from 'effect'

import { UnavailableQuestionPath } from './LearningContentErrors.js'
import { type WrittenClassification } from './QuestionDraft.js'

export const pathChanges = Effect.fnUntraced(function* (input: {
  readonly chosen: ReadonlyArray<QualificationPathId>
  readonly available: ReadonlyArray<QualificationPathId>
  readonly assigned: ReadonlyArray<QualificationPathId>
}) {
  const chosen = Arr.dedupe(input.chosen)

  if (Arr.difference(chosen, input.available).length > 0) {
    return yield* new UnavailableQuestionPath()
  }

  return {
    added: Arr.difference(chosen, input.assigned),
    removed: Arr.difference(input.assigned, chosen),
  }
})

export const requireAssignedImportance = Effect.fnUntraced(function* (
  classification: WrittenClassification | null | undefined,
  assigned: ReadonlyArray<QualificationPathId>,
) {
  if (classification?.importance.some(entry => !assigned.includes(entry.pathId))) {
    return yield* new UnavailableQuestionPath()
  }
})
