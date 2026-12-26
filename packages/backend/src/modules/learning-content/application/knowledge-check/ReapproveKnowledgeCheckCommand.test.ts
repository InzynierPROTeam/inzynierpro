import { describe, expect, it } from '@effect/vitest'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { reapproveKnowledgeCheckOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as ReapproveKnowledgeCheckCommand from './ReapproveKnowledgeCheckCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers(
        'lockCheck',
        Option.some({ ...fix.knowledgeCheck, outdated: true, draft: Option.none() }),
      ),
      copyRevision: recorder.answers('copyRevision', {
        revisionId: fix.checkDraftId,
        version: fix.version,
      }),
      publishDraft: recorder.answers('publishDraft', undefined),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

describe('reapproving a knowledge check', () => {
  it.effect('publishes a copy resting on the current question revision', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* ReapproveKnowledgeCheckCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.oralId, checkId: fix.checkId, revisionId: fix.checkRevisionId },
        oralRevisionId: fix.oralRevisionId,
      })

      expect(recorder.calls.get('publishDraft')).toEqual([
        { checkId: fix.checkId, revisionId: fix.checkDraftId, oralRevisionId: fix.oralRevisionId },
      ])
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentPublishPermission}`,
        'lockOral',
        'lockCheck',
        'copyRevision',
        'publishDraft',
        `activity ${reapproveKnowledgeCheckOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
