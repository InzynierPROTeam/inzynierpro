import { describe, expect, it } from '@effect/vitest'
import { contentEditPermission } from '@inzpro/domain/common/permission'
import { QuestionDraftVersion } from '@inzpro/domain/modules/learning-content/question-draft'
import { saveWrittenDraftOperation } from '@inzpro/domain/modules/staff/staff-activity'
import { Effect, Layer, Option } from 'effect'
import { ReferenceDocuments } from '~backend/modules/sources/public.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import * as fix from '../../testing/EditingStubs.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'
import * as SaveWrittenDraftCommand from './SaveWrittenDraftCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.writtenQuestion)),
      saveDraft: recorder.answers('saveDraft', QuestionDraftVersion.make(2)),
    }),
    Layer.mock(ReferenceDocuments, {
      exist: recorder.answers('exist', true),
    }),
    Layer.mock(StoredFiles, {}),
  )

  return { recorder, layer }
}

describe('saving a written draft', () => {
  it.effect('stores the content and answers the next version', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const saved = yield* SaveWrittenDraftCommand.execute({
        actorId: fix.actorId,
        target: { questionId: fix.writtenId, revisionId: fix.writtenDraftId, version: fix.version },
        content: { body: 'Pytanie', answers: [], explanation: fix.explanation, references: [] },
      })

      expect(saved.version).toBe(2)
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestion',
        'exist',
        'saveDraft',
        `activity ${saveWrittenDraftOperation} ${fix.writtenId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('writes nothing over a draft another editor saved', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        SaveWrittenDraftCommand.execute({
          actorId: fix.actorId,
          target: {
            questionId: fix.writtenId,
            revisionId: fix.writtenDraftId,
            version: QuestionDraftVersion.make(2),
          },
          content: { body: 'Pytanie', answers: [], explanation: fix.explanation, references: [] },
        }),
      )

      expect(refused._tag).toBe('StaleDraft')
      expect(recorder.entries).toEqual([
        'begin',
        `require ${contentEditPermission}`,
        'lockQuestion',
        'rollback',
      ])
    }).pipe(Effect.provide(layer))
  })
})
