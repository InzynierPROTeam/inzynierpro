import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/EditingStubs.js'
import * as QuestionReferencesProjection from './QuestionReferencesProjection.js'
import { QuestionReferencesService } from './QuestionReferencesService.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mock(QuestionReferencesService, {
    written: recorder.answers('written', []),
    oral: recorder.answers('oral', []),
  })

  return { recorder, layer }
}

describe('a question with its references', () => {
  it.effect('takes those of the revision it shows on the learner path', () => {
    const { recorder, layer } = world()
    const written = { questionRevisionId: fix.writtenRevisionId }
    const oral = { oralRevisionId: fix.oralRevisionId }

    return Effect.gen(function* () {
      expect(
        yield* QuestionReferencesProjection.withWrittenQuestionReferences(fix.firstPathId)(written),
      ).toEqual({ question: written, references: [] })
      expect(
        yield* QuestionReferencesProjection.withOralQuestionReferences(fix.firstPathId)(oral),
      ).toEqual({ question: oral, references: [] })
      expect(recorder.calls.get('written')).toEqual([fix.firstPathId, fix.writtenRevisionId])
      expect(recorder.calls.get('oral')).toEqual([fix.firstPathId, fix.oralRevisionId])
    }).pipe(Effect.provide(layer))
  })
})
