import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveOralDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as PathAssignmentPolicy from '../../domain/PathAssignmentPolicy.js'
import type { OralDraftContent, OralDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { requireReferencedDocuments, requireStoredImages } from '../DraftContent.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: OralDraftRef
  readonly content: OralDraftContent
}

export const execute = Effect.fn('LearningContent.SaveOralDraftCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const storedFiles = yield* StoredFiles
  const referenceDocuments = yield* ReferenceDocuments
  const staffChanges = yield* StaffChanges
  const oralQuestionRepository = yield* OralQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        const question = yield* lockOralQuestion(input.target.questionId)
        yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.SaveDraft(input.target),
        )

        if (input.content.classification?.importance.length) {
          const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
          yield* PathAssignmentPolicy.requireAssignedImportance(
            input.content.classification,
            yield* oralQuestionStructureRepository.assignedPathIds(question.id),
          )
        }

        yield* requireStoredImages(storedFiles, [
          input.content.body,
          input.content.answer,
          ...(input.content.expansion ? [input.content.expansion] : []),
        ])
        yield* requireReferencedDocuments(referenceDocuments, input.content.references)

        const version = yield* oralQuestionRepository.saveDraft(
          input.target.revisionId,
          input.content,
        )

        return { ...input.target, version }
      }),
      () => ({ operation: saveOralDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
