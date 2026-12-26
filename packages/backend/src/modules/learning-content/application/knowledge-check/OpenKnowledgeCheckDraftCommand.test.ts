import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { openKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as OpenKnowledgeCheckDraftCommand from './OpenKnowledgeCheckDraftCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers(
        'lockCheck',
        Option.some({ ...fix.knowledgeCheck, draft: Option.none() }),
      ),
      copyRevision: recorder.answers('copyRevision', {
        revisionId: fix.checkDraftId,
        version: fix.version,
      }),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

const resuming = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers('lockCheck', Option.some(fix.knowledgeCheck)),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

describe('opening a knowledge check draft', () => {
  it.effect('copies the current revision into a draft', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const draft = yield* OpenKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.oralId, checkId: fix.checkId },
      })

      expect(draft).toMatchObject({ checkId: fix.checkId, revisionId: fix.checkDraftId })
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockOral',
        'lockCheck',
        'copyRevision',
        `activity ${openKnowledgeCheckDraftOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('resumes the draft that is already open', () => {
    const { recorder, layer } = resuming()

    return Effect.gen(function* () {
      const draft = yield* OpenKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.oralId, checkId: fix.checkId },
      })

      expect(draft).toMatchObject({ revisionId: fix.checkDraftId })
      expect(recorder.calls.has('copyRevision')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
