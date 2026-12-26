import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { saveKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as SaveKnowledgeCheckDraftCommand from './SaveKnowledgeCheckDraftCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers('lockCheck', Option.some(fix.knowledgeCheck)),
      saveDraft: recorder.answers('saveDraft', QuestionDraftVersion.make(2)),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
    Layer.mock(StoredFiles, {}),
  )

  return { recorder, layer }
}

const content = {
  format: 'multiple_choice' as const,
  prompt: 'Pytanie?',
  options: [],
  explanation: fix.explanation,
}

describe('saving a knowledge check draft', () => {
  it.effect('stores it against the current question revision', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const saved = yield* SaveKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        target: {
          questionId: fix.oralId,
          checkId: fix.checkId,
          revisionId: fix.checkDraftId,
          version: fix.version,
        },
        content,
      })

      expect(saved.version).toBe(2)
      expect(recorder.calls.get('saveDraft')).toMatchObject([
        { revisionId: fix.checkDraftId, oralRevisionId: fix.oralRevisionId },
      ])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockOral',
        'lockCheck',
        'saveDraft',
        `activity ${saveKnowledgeCheckDraftOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
