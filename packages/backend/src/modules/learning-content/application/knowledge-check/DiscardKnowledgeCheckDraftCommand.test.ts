import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { discardKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as DiscardKnowledgeCheckDraftCommand from './DiscardKnowledgeCheckDraftCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers('lockCheck', Option.some(fix.knowledgeCheck)),
      discardDraft: recorder.answers('discardDraft', undefined),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

const unpublished = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers(
        'lockCheck',
        Option.some({ ...fix.knowledgeCheck, published: false }),
      ),
      removeCheck: recorder.answers('removeCheck', undefined),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

describe('discarding a knowledge check draft', () => {
  it.effect('removes only the draft of a published check', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const discarded = yield* DiscardKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        target: {
          questionId: fix.oralId,
          checkId: fix.checkId,
          revisionId: fix.checkDraftId,
          version: fix.version,
        },
      })

      expect(discarded).toEqual({ checkRemoved: false })
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockOral',
        'lockCheck',
        'discardDraft',
        `activity ${discardKnowledgeCheckDraftOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('removes a check that was never published', () => {
    const { recorder, layer } = unpublished()

    return Effect.gen(function* () {
      const discarded = yield* DiscardKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        target: {
          questionId: fix.oralId,
          checkId: fix.checkId,
          revisionId: fix.checkDraftId,
          version: fix.version,
        },
      })

      expect(discarded).toEqual({ checkRemoved: true })
      expect(recorder.calls.get('removeCheck')).toEqual([fix.checkId])
    }).pipe(Effect.provide(layer))
  })
})
