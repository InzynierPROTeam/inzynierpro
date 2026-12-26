import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { WrittenQuestionRepository } from '../ports/WrittenQuestionRepository.js'
import * as SetWrittenQuestionPathsCommand from './SetWrittenQuestionPathsCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(WrittenQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.writtenQuestion)),
      pathIdsWithDocument: recorder.answers('available', [fix.firstPathId, fix.secondPathId]),
      assignedPathIds: recorder.answers('assignedPathIds', [fix.firstPathId]),
      assignPaths: recorder.answers('assignPaths', undefined),
      unassignPaths: recorder.answers('unassignPaths', undefined),
      addPathChanges: recorder.answers('addPathChanges', undefined),
    }),
  )

  return { recorder, layer }
}

describe('choosing the paths of a written question', () => {
  it.effect('moves the question to the chosen paths and keeps the history', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* SetWrittenQuestionPathsCommand.execute({
        actorId: fix.actorId,
        questionId: fix.writtenId,
        pathIds: [fix.secondPathId],
      })

      expect(recorder.calls.get('unassignPaths')).toEqual([fix.writtenId, [fix.firstPathId]])
      expect(recorder.entries).toContain('addPathChanges')
      expect(recorder.entries.at(-1)).toBe('commit')
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a path the question is not available for', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        SetWrittenQuestionPathsCommand.execute({
          actorId: fix.actorId,
          questionId: fix.writtenId,
          pathIds: [QualificationPathId.make(fix.actorId)],
        }),
      )

      expect(refused._tag).toBe('UnavailableQuestionPath')
      expect(recorder.calls.has('assignPaths')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
