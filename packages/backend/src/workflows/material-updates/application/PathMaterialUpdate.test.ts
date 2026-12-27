import { describe, expect, it } from '@effect/vitest'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { PathScopeVersionId } from '@inzpro/domain/modules/learning-content/path-scope'
import { WrittenQuestionId } from '@inzpro/domain/modules/learning-content/written-question'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { DateTime, Effect, Layer, Option } from 'effect'
import { NotificationDelivery } from '~backend/modules/notifications/public.js'
import { LearnerPaths } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  MaterialUpdateRunId,
  type QuestionEventKind,
  type ScopeVersionChange,
} from '../domain/MaterialUpdate.js'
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
  scoped = [],
}: {
  readonly started?: boolean
  readonly kind?: QuestionEventKind
  readonly scoped?: ReadonlyArray<ScopeVersionChange>
} = {}) => {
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
      startScopeChange: () => note('start scope change').pipe(Effect.as(Option.some(updateId))),
    }),
    Layer.mock(MaterialUpdateReader)({
      questionEvents: () =>
        note('read events').pipe(Effect.as({ written: [{ questionId, kind, at }], oral: [] })),
      scopeChanges: () => Effect.succeed(scoped),
      studying: (_, __, userIds) => Effect.succeed(userIds.slice(0, 1)),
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

  it.effect('tells only the learners of a new scope version what it brought', () => {
    const { entries, layer } = stubs({
      kind: 'cosmetic',
      scoped: [
        {
          versionId: PathScopeVersionId.make('0190a000-0000-7000-8000-000000000005'),
          written: [{ questionId, change: 'new' }],
          oral: [],
        },
      ],
    })

    return Effect.gen(function* () {
      yield* collect

      expect(entries.slice(0, 4)).toEqual(['start', 'read events', 'start scope change', 'record'])
      expect(entries.filter(entry => entry.startsWith('notify'))).toEqual([
        'notify 0',
        'notify 0',
        'notify 1',
        'notify 0',
      ])
    }).pipe(Effect.provide(layer))
  })
})
