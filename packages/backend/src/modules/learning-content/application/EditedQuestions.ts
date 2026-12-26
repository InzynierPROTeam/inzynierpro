import type { OralQuestionId } from '@inzpro/domain/modules/learning-content/oral-question'
import type { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { Effect, Option } from 'effect'

import type { KnowledgeCheckTarget } from '../domain/knowledge-check/KnowledgeCheck.js'
import {
  KnowledgeCheckNotFound,
  OralQuestionNotFound,
  WrittenQuestionNotFound,
} from './LearningContentApplicationErrors.js'
import { KnowledgeCheckRepository } from './ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from './ports/OralQuestionRepository.js'
import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'

export const lockWrittenQuestion = Effect.fn('LearningContent.EditedQuestions.lockWrittenQuestion')(
  function* (questionId: WrittenQuestionId) {
    const writtenQuestionRepository = yield* WrittenQuestionRepository
    const question = yield* writtenQuestionRepository.lockQuestion(questionId)

    if (Option.isNone(question)) {
      return yield* new WrittenQuestionNotFound()
    }

    return question.value
  },
)

export const lockOralQuestion = Effect.fn('LearningContent.EditedQuestions.lockOralQuestion')(
  function* (questionId: OralQuestionId) {
    const oralQuestionRepository = yield* OralQuestionRepository
    const question = yield* oralQuestionRepository.lockQuestion(questionId)

    if (Option.isNone(question)) {
      return yield* new OralQuestionNotFound()
    }

    return question.value
  },
)

export const lockKnowledgeCheck = Effect.fn('LearningContent.EditedQuestions.lockKnowledgeCheck')(
  function* (target: KnowledgeCheckTarget) {
    const question = yield* lockOralQuestion(target.questionId)
    const knowledgeCheckRepository = yield* KnowledgeCheckRepository
    const check = yield* knowledgeCheckRepository.lockCheck(target.questionId, target.checkId)

    if (Option.isNone(check)) {
      return yield* new KnowledgeCheckNotFound()
    }

    return { question, check: check.value }
  },
)
