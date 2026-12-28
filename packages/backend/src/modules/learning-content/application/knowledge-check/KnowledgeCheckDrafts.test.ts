import { describe, expect, it } from '@effect/vitest'
import { mcpQuestionOrigin } from '@inzpro/domain/modules/learning-content/question-draft'
import { Effect, Layer } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { KnowledgeCheckDrafts } from './KnowledgeCheckDrafts.js'

const content = {
  format: 'multiple_choice' as const,
  prompt: 'Pytanie?',
  options: [],
  explanation: fix.explanation,
}

describe('KnowledgeCheckDrafts', () => {
  it.effect('reports a question that does not exist', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        KnowledgeCheckDrafts.use(knowledgeCheckDrafts =>
          knowledgeCheckDrafts.create(fix.actorId, fix.oralId, content, mcpQuestionOrigin),
        ),
      )

      expect(failure._tag).toBe('OralQuestionNotFound')
    }).pipe(
      Effect.provide(
        KnowledgeCheckDrafts.layer.pipe(
          Layer.provide(
            Layer.mergeAll(
              Layer.mock(KnowledgeCheckRepository)({}),
              Layer.mock(OralQuestionRepository)({ lockQuestion: () => Effect.succeedNone }),
              Layer.mock(StoredFiles)({}),
            ),
          ),
        ),
      ),
    ),
  )
})
