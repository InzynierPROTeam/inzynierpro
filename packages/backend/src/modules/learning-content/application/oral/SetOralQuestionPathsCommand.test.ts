import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'

import * as fix from '../../testing/EditingStubs.js'
import { OralQuestionRepository } from '../ports/OralQuestionRepository.js'
import { OralQuestionStructureRepository } from '../ports/OralQuestionStructureRepository.js'
import * as SetOralQuestionPathsCommand from './SetOralQuestionPathsCommand.js'

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.mergeAll(
    recorder.staff(),
    Layer.mock(OralQuestionRepository, {
      lockQuestion: recorder.answers('lockQuestion', Option.some(fix.oralQuestion)),
    }),
    Layer.mock(OralQuestionStructureRepository, {
      lockQuestionCategory: recorder.answers('lockQuestionCategory', true),
      pathIdsWithCategory: recorder.answers('available', [fix.firstPathId, fix.secondPathId]),
      assignedPathIds: recorder.answers('assignedPathIds', [fix.firstPathId]),
      assignPaths: recorder.answers('assignPaths', undefined),
      unassignPaths: recorder.answers('unassignPaths', undefined),
      pathNames: recorder.answers('pathNames', [
        { pathId: fix.firstPathId, name: 'A' },
        { pathId: fix.secondPathId, name: 'B' },
      ]),
      addStructureChange: recorder.answers('addStructureChange', undefined),
    }),
  )

  return { recorder, layer }
}

describe('choosing the paths of a oral question', () => {
  it.effect('moves the question to the chosen paths and keeps the history', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* SetOralQuestionPathsCommand.execute({
        actorId: fix.actorId,
        questionId: fix.oralId,
        pathIds: [fix.secondPathId],
      })

      expect(recorder.calls.get('unassignPaths')).toEqual([fix.oralId, [fix.firstPathId]])
      expect(recorder.entries).toContain('addStructureChange')
      expect(recorder.entries.at(-1)).toBe('commit')
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a path the question is not available for', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const refused = yield* Effect.flip(
        SetOralQuestionPathsCommand.execute({
          actorId: fix.actorId,
          questionId: fix.oralId,
          pathIds: [QualificationPathId.make(fix.actorId)],
        }),
      )

      expect(refused._tag).toBe('UnavailableQuestionPath')
      expect(recorder.calls.has('assignPaths')).toBe(false)
    }).pipe(Effect.provide(layer))
  })
})
