import { describe, expect, it } from '@effect/vitest'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import { trueFalseCheckOptions } from '@inzpro/domain/modules/learning-content/oral-knowledge-check'
import { publishKnowledgeCheckDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { KnowledgeCheckRepository } from '../ports/KnowledgeCheckRepository.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import * as PublishKnowledgeCheckDraftCommand from './PublishKnowledgeCheckDraftCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    fix.noFlaggedProposals,
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers('lockCheck', Option.some(fix.knowledgeCheck)),
      publishableContent: recorder.answers(
        'publishableContent',
        Option.some({
          format: 'true_false' as const,
          options: trueFalseCheckOptions(true),
          explanation: fix.explanation,
        }),
      ),
      publishDraft: recorder.answers('publishDraft', undefined),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

const incomplete = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    fix.noFlaggedProposals,
    Layer.mock(KnowledgeCheckRepository, {
      lockCheck: recorder.answers('lockCheck', Option.some(fix.knowledgeCheck)),
      publishableContent: recorder.answers('publishableContent', Option.none()),
    }),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockOral', Option.some(fix.oralQuestion)),
    }),
  )

  return { recorder, layer }
}

describe('publishing a knowledge check', () => {
  it.effect('publishes a complete draft', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* PublishKnowledgeCheckDraftCommand.execute({
        actorId: fix.actorId,
        target: {
          questionId: fix.oralId,
          checkId: fix.checkId,
          revisionId: fix.checkDraftId,
          version: fix.version,
        },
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
        'publishableContent',
        'publishDraft',
        `activity ${publishKnowledgeCheckDraftOperation} ${fix.checkId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a draft with incomplete content', () => {
    const { recorder, layer } = incomplete()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        PublishKnowledgeCheckDraftCommand.execute({
          actorId: fix.actorId,
          target: {
            questionId: fix.oralId,
            checkId: fix.checkId,
            revisionId: fix.checkDraftId,
            version: fix.version,
          },
          oralRevisionId: fix.oralRevisionId,
        }),
      )

      expect(refused._tag).toBe('InvalidDraftContent')
      expect(recorder.entries).toContain('rollback')
    }).pipe(Effect.provide(layer))
  })

  it.effect('waits for an editor to check what changed under a proposal', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        PublishKnowledgeCheckDraftCommand.execute({
          actorId: fix.actorId,
          target: {
            questionId: fix.oralId,
            checkId: fix.checkId,
            revisionId: fix.checkDraftId,
            version: fix.version,
          },
          oralRevisionId: fix.oralRevisionId,
        }),
      )

      expect(refused._tag).toBe('CompatibilityCheckPending')
      expect(recorder.calls.has('publishDraft')).toBe(false)
    }).pipe(Effect.provide(Layer.merge(layer, fix.flaggedProposals)))
  })
})
