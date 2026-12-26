import { describe, expect, it } from '@effect/vitest'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { withdrawKnowledgeCheckRevisionOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as WithdrawKnowledgeCheckRevisionCommand from './WithdrawKnowledgeCheckRevisionCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers('lockCheck', Option.some(fix.knowledgeCheck)),
      withdrawRevision: recorder.answers('withdrawRevision', undefined),
      revisionPublication: recorder.answers(
        'revisionPublication',
        Option.some({ published: true, withdrawn: false }),
      ),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

describe('withdrawing a knowledge check', () => {
  it.effect('withdraws a published revision', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* WithdrawKnowledgeCheckRevisionCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.oralId, checkId: fix.checkId, revisionId: fix.checkRevisionId },
        reason: 'Błąd.',
      })

      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentPublishPermission}`,
        'lockOral',
        'lockCheck',
        'revisionPublication',
        'withdrawRevision',
        `activity ${withdrawKnowledgeCheckRevisionOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })
})
