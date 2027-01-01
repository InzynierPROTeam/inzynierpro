import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { KnowledgeCheckDrafts } from '~backend/modules/learning-content/public.js'
import * as fix from '~backend/modules/learning-content/testing/EditingStubs.js'

import * as world from '../testing/ProposalWorld.js'
import * as ProposeKnowledgeCheckCommand from './ProposeKnowledgeCheckCommand.js'

describe('proposing a knowledge check', () => {
  it.effect('compares the revision the client read with the one the check was saved over', () => {
    const recorder = fix.makeRecorder()

    const layer = Layer.mergeAll(
      recorder.staff(),
      world.recording(recorder),
      Layer.mock(KnowledgeCheckDrafts)({
        create: recorder.answers('create', {
          questionId: fix.oralId,
          checkId: fix.checkId,
          revisionId: fix.checkDraftId,
          version: fix.version,
          oralRevisionId: fix.oralDraftId,
        }),
      }),
    )

    return Effect.gen(function* () {
      yield* ProposeKnowledgeCheckCommand.execute({
        actorId: fix.actorId,
        questionId: fix.oralId,
        readRevisionId: fix.oralRevisionId,
        content: {
          format: 'multiple_choice',
          prompt: 'Pytanie?',
          options: [],
          explanation: fix.explanation,
        },
        provenance: world.provenance('knowledge_check'),
      })

      expect(recorder.calls.get('record')).toMatchObject([
        {
          revisionId: fix.checkDraftId,
          basis: Option.some({
            readRevisionId: fix.oralRevisionId,
            currentRevisionId: fix.oralDraftId,
          }),
        },
      ])
    }).pipe(Effect.provide(layer))
  })
})
