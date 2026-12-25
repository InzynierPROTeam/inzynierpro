import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { MaterialUpdateRunId, type QuestionEventKind } from '../domain/MaterialUpdate.js'
import { collectPathUpdate } from './PathMaterialUpdate.js'
import { MaterialUpdateReader } from './ports/MaterialUpdateReader.js'
import { MaterialUpdateRepository } from './ports/MaterialUpdateRepository.js'

const pathId = QualificationPathId.make('0190a000-0000-7000-8000-000000000001')
const runId = MaterialUpdateRunId.make('0190a000-0000-7000-8000-000000000002')
const updateId = MaterialUpdateId.make('0190a000-0000-7000-8000-000000000003')
const questionId = WrittenQuestionId.make('0190a000-0000-7000-8000-000000000004')
const at = DateTime.makeUnsafe('2026-12-01T00:00:00.000Z')

const userId = (number: number) =>
  UserId.make(`0190a000-0000-7000-8000-${String(number).padStart(12, '0')}`)

const learners = [
  { userId: userId(1), accessScope: 'oral' as const },
  ...Array.from({ length: 500 }, (_, index) => ({
    userId: userId(index + 2),
    accessScope: 'written' as const,
  })),
]

const stubs = ({
  started = true,
  kind = 'substantive',
}: { readonly started?: boolean; readonly kind?: QuestionEventKind } = {}) => {
  const { entries, note } = makeJournal()

  const layer = Layer.mergeAll(
    Layer.mock(MaterialUpdateRepository)({
      start: () =>
        note('start').pipe(
          Effect.as(
            started
              ? Option.some({ id: updateId, window: { from: at, until: at } })
              : Option.none(),
          ),
        ),
      recordChanges: () => note('record'),
    }),
    Layer.mock(MaterialUpdateReader)({
      questionEvents: () =>
        note('read events').pipe(Effect.as({ written: [{ questionId, kind, at }], oral: [] })),
    }),
    Layer.mock(LearnerPaths)({
      activeLearners: (_, after, size) => {
        const from = Option.match(after, {
          onNone: () => 0,
          onSome: id => learners.findIndex(learner => learner.userId === id) + 1,
        })

        return Effect.succeed(learners.slice(from, from + size))
      },
    }),
    Layer.mock(NotificationDelivery)({
      deliver: userIds => note(`notify ${userIds.length}`),
    }),
  )

  return { entries, layer }
}

const collect = collectPathUpdate(pathId, runId)

describe('PathMaterialUpdate', () => {
  it.effect('records the changes and notifies every learner who sees them, in batches', () => {
    const { entries, layer } = stubs()

    return Effect.gen(function* () {
      yield* collect

      expect(entries.slice(0, 3)).toEqual(['start', 'read events', 'record'])
      expect(entries.filter(entry => entry.startsWith('notify'))).toEqual([
        'notify 499',
        'notify 0',
        'notify 1',
        'notify 0',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('does nothing for a path this run already collected', () => {
    const { entries, layer } = stubs({ started: false })

    return Effect.gen(function* () {
      yield* collect

      expect(entries).toEqual(['start'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('records and sends nothing for changes not worth a notice', () => {
    const { entries, layer } = stubs({ kind: 'cosmetic' })

    return Effect.gen(function* () {
      yield* collect

      expect(entries).toEqual(['start', 'read events'])
    }).pipe(Effect.provide(layer))
  })
})
