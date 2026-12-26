import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'

import * as fix from '../testing/EditingStubs.js'
import { OralQuestionStructureRepository } from './ports/OralQuestionStructureRepository.js'
import { WrittenQuestionRepository } from './ports/WrittenQuestionRepository.js'
import * as QuestionPaths from './QuestionPaths.js'

const available = [fix.firstPathId, fix.secondPathId]

const world = () => {
  const recorder = fix.makeRecorder()

  const layer = Layer.merge(
    Layer.mock(WrittenQuestionRepository, {
      pathIdsWithDocument: recorder.answers('available', available),
      assignedPathIds: recorder.answers('assigned', [fix.firstPathId]),
      assignPaths: recorder.answers('assign', undefined),
      unassignPaths: recorder.answers('unassign', undefined),
      addPathChanges: recorder.answers('history', undefined),
    }),
    Layer.mock(OralQuestionStructureRepository, {
      pathIdsWithCategory: recorder.answers('available', available),
      assignedPathIds: recorder.answers('assigned', [fix.firstPathId]),
      assignPaths: recorder.answers('assign', undefined),
      unassignPaths: recorder.answers('unassign', undefined),
      pathNames: recorder.answers('names', [
        { pathId: fix.firstPathId, name: 'A' },
        { pathId: fix.secondPathId, name: 'B' },
      ]),
      addStructureChange: recorder.answers('history', undefined),
    }),
  )

  return { recorder, layer }
}

const written = { question: fix.writtenQuestion, actorId: fix.actorId }
const oral = { question: fix.oralQuestion, actorId: fix.actorId }

describe('changing the paths of a written question', () => {
  it.effect('records what was added and what was removed', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* QuestionPaths.changeWrittenQuestionPaths({ ...written, pathIds: [fix.secondPathId] })

      expect(recorder.calls.get('history')).toMatchObject([
        {
          changes: [
            { pathId: fix.secondPathId, change: 'added' },
            { pathId: fix.firstPathId, change: 'removed' },
          ],
        },
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('writes nothing when the paths stay', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      yield* QuestionPaths.changeWrittenQuestionPaths({ ...written, pathIds: [fix.firstPathId] })

      expect(recorder.entries).toEqual(['available', 'assigned'])
    }).pipe(Effect.provide(layer))
  })
})

describe('changing the paths of an oral question', () => {
  it.effect('answers whether anything changed', () => {
    const { recorder, layer } = world()

    return Effect.gen(function* () {
      const change = (pathIds: typeof available) =>
        QuestionPaths.changeOralQuestionPaths({ ...oral, pathIds })

      expect(yield* change([fix.firstPathId])).toBe(false)
      expect(recorder.calls.has('history')).toBe(false)
      expect(yield* change(available)).toBe(true)
      expect(recorder.calls.get('history')).toMatchObject([{ label: 'B' }])
    }).pipe(Effect.provide(layer))
  })
})
