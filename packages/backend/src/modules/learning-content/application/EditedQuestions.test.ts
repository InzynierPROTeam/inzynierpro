import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/EditingStubs.js'
import * as EditedQuestions from './EditedQuestions.js'
import { KnowledgeCheckRepository } from './ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from './ports/OralQuestionRepository.js'
import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'

const target = { questionId: fix.oralId, checkId: fix.checkId }

const repositories = (found: boolean, checkFound = found) =>
  Layer.mergeAll(
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: () => Effect.succeed(Option.liftPredicate(fix.writtenQuestion, () => found)),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: () => Effect.succeed(Option.liftPredicate(fix.oralQuestion, () => found)),
    }),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: () => Effect.succeed(Option.liftPredicate(fix.knowledgeCheck, () => checkFound)),
    }),
  )

describe('locking a question to edit it', () => {
  it.effect('answers the locked state', () =>
    Effect.gen(function* () {
      expect(yield* EditedQuestions.lockWrittenQuestion(fix.writtenId)).toBe(fix.writtenQuestion)
      expect(yield* EditedQuestions.lockKnowledgeCheck(target)).toEqual({
        question: fix.oralQuestion,
        check: fix.knowledgeCheck,
      })
    }).pipe(Effect.provide(repositories(true))),
  )

  it.effect('refuses what does not exist', () =>
    Effect.gen(function* () {
      const tags = yield* Effect.all([
        Effect.flip(EditedQuestions.lockWrittenQuestion(fix.writtenId)),
        Effect.flip(EditedQuestions.lockOralQuestion(fix.oralId)),
      ])

      expect(tags.map(error => error._tag)).toEqual([
        'WrittenQuestionNotFound',
        'OralQuestionNotFound',
      ])
    }).pipe(Effect.provide(repositories(false))),
  )

  it.effect('refuses a check the question does not have', () =>
    Effect.gen(function* () {
      const refused = yield* Effect.flip(EditedQuestions.lockKnowledgeCheck(target))

      expect(refused._tag).toBe('KnowledgeCheckNotFound')
    }).pipe(Effect.provide(repositories(true, false))),
  )
})
