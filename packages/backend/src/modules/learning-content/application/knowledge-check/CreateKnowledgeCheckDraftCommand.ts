import { contentEditPermission } from '@inzpro/domain/common/permission'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { manualQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import type { KnowledgeCheckDraftContent } from '../../domain/knowledge-check/KnowledgeCheck.js'
import * as KnowledgeCheckDecider from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { KnowledgeCheckCommand } from '../../domain/knowledge-check/KnowledgeCheckDecider.js'
import { requireStoredImages } from '../DraftContent.js'
import { lockOralQuestion } from '../EditedQuestions.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'

type Input = {
  readonly actorId: UserId
  readonly questionId: OralQuestionId
  readonly content: KnowledgeCheckDraftContent
}

export const execute = Effect.fn('LearningContent.CreateKnowledgeCheckDraftCommand.execute')(
  function* (input: Input) {
    const transaction = yield* Transaction
    const storedFiles = yield* StoredFiles
    const staffChanges = yield* StaffChanges
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository

    return yield* transaction.run(
      staffChanges.perform(
        input.actorId,
        contentEditPermission,
        Effect.gen(function* () {
          const question = yield* lockOralQuestion(input.questionId)
          const oralRevisionId = question.currentRevisionId
          yield* KnowledgeCheckDecider.decide(
            Option.none(),
            KnowledgeCheckCommand.Create({ basis: question, oralRevisionId }),
          )
          yield* requireStoredImages(storedFiles, [input.content.explanation])

          return yield* knowledgeCheckRepository.createCheck({
            questionId: input.questionId,
            oralRevisionId,
            authorId: input.actorId,
            content: input.content,
            origin: manualQuestionOrigin,
          })
        }),
        result => ({ operation: createKnowledgeCheckOperation, resourceId: result.checkId }),
      ),
    )
  },
)
