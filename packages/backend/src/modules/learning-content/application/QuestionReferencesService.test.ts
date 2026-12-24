import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../testing/EditingStubs.js'
import { QuestionReferenceReader } from './ports/QuestionReferenceReader.js'
import { QuestionReferencesService } from './QuestionReferencesService.js'

// SAFETY: only the fields an excerpt depends on matter to the service.
const cited = {
  documentCode: 'pb',
  address: Option.none(),
  kind: 'direct_basis',
  isLinked: false,
  siblingOrderedSections: [],
} as never

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = QuestionReferencesService.layer.pipe(
    Layer.provide(
      Layer.mock(QuestionReferenceReader, {
        writtenRevisionReferences: recorder.answers(
          'written',
          new Map([[fix.writtenRevisionId, [cited]]]),
        ),
        oralRevisionReferences: recorder.answers('oral', new Map()),
      }),
    ),
  )

  return { recorder, layer }
}

describe('the references of a revision', () => {
  it.effect('come with an excerpt and without the sections it was cut from', () => {
    const { layer } = world()

    return Effect.gen(function* () {
      const questionReferencesService = yield* QuestionReferencesService

      const [first] = yield* questionReferencesService.written(
        fix.firstPathId,
        fix.writtenRevisionId,
      )

      expect(first).toMatchObject({ documentCode: 'pb', excerpt: Option.none() })
      expect(first).not.toHaveProperty('siblingOrderedSections')
      expect(yield* questionReferencesService.written(fix.firstPathId, fix.writtenDraftId)).toEqual(
        [],
      )
      expect(yield* questionReferencesService.oral(fix.firstPathId, fix.oralRevisionId)).toEqual([])
    }).pipe(Effect.provide(layer))
  })

  it.effect('are not read for no revisions', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const questionReferencesService = yield* QuestionReferencesService

      expect(yield* questionReferencesService.writtenMany(fix.firstPathId, [])).toEqual(new Map())
      expect(recorder.entries).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
