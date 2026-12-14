import type { OralRevisionId } from '@inzpro/domain/modules/learning-content/oral-question'
import { Effect, Option } from 'effect'

import type {
  EditableKnowledgeCheck,
  KnowledgeCheckDraft,
  KnowledgeCheckTarget,
} from '../domain/knowledge-check-draft.model.js'
import {
  StaleKnowledgeCheckDraft,
  UnavailableKnowledgeCheckBasis,
  UnknownKnowledgeCheck,
} from '../domain/knowledge-check.errors.js'
import type { EditableOralQuestion } from '../domain/oral-draft.model.js'
import { KnowledgeCheckDraftRepository } from './knowledge-check-draft.repository.js'

export const lockKnowledgeCheck = Effect.fn('LearningContent.lockKnowledgeCheck')(function* ({
  questionId,
  checkId,
}: KnowledgeCheckTarget) {
  const knowledgeCheckDraftRepository = yield* KnowledgeCheckDraftRepository
  const check = yield* knowledgeCheckDraftRepository.lockCheck(questionId, checkId)

  if (Option.isNone(check)) {
    return yield* new UnknownKnowledgeCheck()
  }

  return check.value
})

export const requireOpenKnowledgeCheckDraft = Effect.fn(
  'LearningContent.requireOpenKnowledgeCheckDraft',
)(function* (check: EditableKnowledgeCheck, expected: KnowledgeCheckDraft) {
  if (
    !Option.exists(
      check.draft,
      draft => draft.revisionId === expected.revisionId && draft.version === expected.version,
    )
  ) {
    return yield* new StaleKnowledgeCheckDraft()
  }
})

export const requireOfferableBasis = Effect.fn('LearningContent.requireOfferableBasis')(function* (
  question: EditableOralQuestion,
  oralRevisionId: OralRevisionId,
) {
  if (!question.published || question.withdrawn || question.currentRevisionId !== oralRevisionId) {
    return yield* new UnavailableKnowledgeCheckBasis()
  }
})
