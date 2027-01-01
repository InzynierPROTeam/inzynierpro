import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import { saveWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as PathAssignmentPolicy from '../../domain/PathAssignmentPolicy.js'
import type { WrittenDraftContent, WrittenDraftRef } from '../../domain/QuestionDraft.js'
import { QuestionLifecycleCommand } from '../../domain/QuestionLifecycleDecider.js'
import * as QuestionLifecycleDecider from '../../domain/QuestionLifecycleDecider.js'
import { requireReferencedDocuments, requireStoredImages } from '../DraftContent.js'
import { lockWrittenQuestion } from '../EditedQuestions.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'

type Input = {
  readonly actorId: UserId
  readonly target: WrittenDraftRef
  readonly content: WrittenDraftContent
}

export const execute = Effect.fn('LearningContent.SaveWrittenDraftCommand.execute')(function* (
  input: Input,
) {
  const transaction = yield* Transaction
  const storedFiles = yield* StoredFiles
  const referenceDocuments = yield* ReferenceDocuments
  const staffChanges = yield* StaffChanges
  const writtenQuestionRepository = yield* WrittenQuestionRepository

  return yield* transaction.run(
    staffChanges.perform(
      input.actorId,
      contentEditPermission,
      Effect.gen(function* () {
        const question = yield* lockWrittenQuestion(input.target.questionId)
        yield* QuestionLifecycleDecider.decide(
          question,
          QuestionLifecycleCommand.SaveDraft(input.target),
        )

        if (input.content.classification?.importance.length) {
          yield* PathAssignmentPolicy.requireAssignedImportance(
            input.content.classification,
            yield* writtenQuestionRepository.assignedPathIds(question.id),
          )
        }

        yield* requireStoredImages(storedFiles, [input.content.explanation])
        yield* requireReferencedDocuments(referenceDocuments, input.content.references)

        const version = yield* writtenQuestionRepository.saveDraft(
          input.target.revisionId,
          input.content,
        )

        return { ...input.target, version }
      }),
      () => ({ operation: saveWrittenDraftOperation, resourceId: input.target.questionId }),
    ),
  )
})
