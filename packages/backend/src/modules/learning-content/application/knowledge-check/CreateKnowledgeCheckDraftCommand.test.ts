import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { createKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as CreateKnowledgeCheckDraftCommand from './CreateKnowledgeCheckDraftCommand.js'
import { KnowledgeCheckDrafts } from './KnowledgeCheckDrafts.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const stubs = Layer.mergeAll(
    Layer.mock(KnowledgeCheckRepository, {
      createCheck: recorder.answers('createCheck', {
        questionId: fix.oralId,
        checkId: fix.checkId,
        revisionId: fix.checkDraftId,
        version: fix.version,
      }),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
    Layer.mock(StoredFiles, {}),
  )

  const layer = Layer.merge(recorder.staff(), KnowledgeCheckDrafts.layer.pipe(Layer.provide(stubs)))

  return { recorder, layer }
}

const content = {
  format: 'multiple_choice' as const,
  prompt: 'Pytanie?',
  options: [],
  explanation: fix.explanation,
}

describe('creating a knowledge check', () => {
  it.effect('creates it over the current revision of the question', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* CreateKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        questionId: fix.oralId,
        content,
      })

      expect(recorder.calls.get('createCheck')).toMatchObject([
        { oralRevisionId: fix.oralRevisionId },
      ])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockOral',
        'createCheck',
        `activity ${createKnowledgeCheckOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
