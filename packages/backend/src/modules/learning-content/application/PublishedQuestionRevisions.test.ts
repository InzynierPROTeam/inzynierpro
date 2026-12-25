import { describe, expect, it } from '@effect/vitest'
import { writtenQuestionRevision } from '@inzpro/domain/modules/learning-content/question-content-revision'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/EditingStubs.js'
import { QuestionRevisionReader } from './ports/QuestionRevisionReader.js'
import { PublishedQuestionRevisions } from './PublishedQuestionRevisions.js'

const revision = {
  kind: writtenQuestionRevision,
  revisionId: fix.writtenRevisionId,
} as const

describe('published question revisions', () => {
  it.effect('asks the reader about the named revisions', () => {
    const recorder = fix.makeRecorder()

    const layer = PublishedQuestionRevisions.layer.pipe(
      Layer.provide(
        Layer.mock(QuestionRevisionReader, {
          isPublishedOnPath: recorder.answers('isPublishedOnPath', true),
          texts: recorder.answers('texts', []),
        }),
      ),
    )

    return Effect.gen(function* () {
      const publishedQuestionRevisions = yield* PublishedQuestionRevisions

      expect(yield* publishedQuestionRevisions.isPublishedOnPath(fix.firstPathId, revision)).toBe(
        true,
      )
      yield* publishedQuestionRevisions.texts([revision])
      expect(recorder.calls.get('isPublishedOnPath')).toEqual([fix.firstPathId, revision])
      expect(recorder.calls.get('texts')).toEqual([[revision]])
    }).pipe(Effect.provide(layer))
  })
})
