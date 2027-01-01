import { Uuid } from '@inzpro/domain/common/id'
import { GuidelinesVersionNumber } from '@inzpro/domain/modules/guidelines/guidelines'
import { knowledgeCheckRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { Effect, Option } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'

import { KnowledgeCheckRepository } from '../application/ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../application/ports/OralQuestionRepository.js'
import type { NewContentProposal } from '../domain/ContentProposal.js'
import * as Editors from './Editors.js'

export const proposedCheck = Effect.gen(function* () {
  const oralQuestionRepository = yield* OralQuestionRepository
  const knowledgeCheckRepository = yield* KnowledgeCheckRepository
  const transaction = yield* Transaction
  const secureRandom = yield* SecureRandom.SecureRandom
  const { userId: authorId } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* Editors.oralCategoryOn(pathId)
  const { documentId, editionId } = yield* Editors.citedUnit(pathId)

  const question = yield* transaction.run(
    oralQuestionRepository.createQuestion({
      categoryId,
      authorId,
      content: Editors.oralContent('Pytanie ze sprawdzianem'),
      origin: 'mcp',
      changeKind: 'initial',
    }),
  )

  const check = yield* transaction.run(
    knowledgeCheckRepository.createCheck({
      questionId: question.questionId,
      oralRevisionId: question.revisionId,
      authorId,
      content: Editors.knowledgeCheckContent('Stwierdzenie'),
      origin: 'mcp',
    }),
  )

  const proposal = {
    kind: knowledgeCheckRevision,
    revisionId: Uuid.make(check.revisionId),
    authorId,
    guidelinesVersions: [
      { kind: 'general', version: GuidelinesVersionNumber.make(1) },
      { kind: 'knowledge_check', version: GuidelinesVersionNumber.make(1) },
    ] as const,
    itemId: WorkItemId.make(yield* secureRandom.uuidV7()),
    basis: Option.some({
      readRevisionId: Uuid.make(question.revisionId),
      currentRevisionId: Uuid.make(question.revisionId),
    }),
    sources: [
      {
        documentId,
        editionId,
        currentEditionId: editionId,
        address: Editors.citedAddress,
        changed: false,
      },
    ],
  } satisfies NewContentProposal

  return proposal
})
