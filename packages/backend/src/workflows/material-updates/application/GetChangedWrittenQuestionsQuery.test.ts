import { describe, expect, it } from '@effect/vitest'
import { PageLimit } from '@inzpro/domain/common/pagination'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { MaterialUpdateId } from '@inzpro/domain/modules/material-updates/material-update'
import { UserQualificationPathVersion } from '@inzpro/domain/modules/preparation/user-qualification-path'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer } from 'effect'
import { PathPermissionDenied, PreparationAccess } from '~backend/modules/preparation/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as GetChangedWrittenQuestionsQuery from './GetChangedWrittenQuestionsQuery.js'
import { MaterialUpdateReader } from './ports/MaterialUpdateReader.js'

const input = {
  userId: UserId.make('0190a000-0000-7000-8000-000000000009'),
  pathId: QualificationPathId.make('0190a000-0000-7000-8000-000000000001'),
  materialUpdateId: MaterialUpdateId.make('0190a000-0000-7000-8000-000000000002'),
  page: { limit: PageLimit.make(10) },
}

const emptyPage = { data: [], meta: { hasMore: false, nextCursor: null } } as const

const stubs = ({ allowed = true, exists = true } = {}) => {
  const { entries, note } = makeJournal()

  const layer = Layer.mergeAll(
    Layer.mock(PreparationAccess)({
      require: (_, __, options) =>
        note(`require ${options?.part}`).pipe(
          Effect.andThen(
            allowed
              ? Effect.succeed({
                  version: UserQualificationPathVersion.make(1),
                  accessScope: 'both',
                  isArchived: false,
                } as const)
              : Effect.fail(new PathPermissionDenied()),
          ),
        ),
    }),
    Layer.mock(MaterialUpdateReader)({
      exists: () => note('find update').pipe(Effect.as(exists)),
      writtenQuestions: () => note('list').pipe(Effect.as(emptyPage)),
    }),
  )

  return { entries, layer }
}

const refusalOf = Effect.map(
  Effect.flip(GetChangedWrittenQuestionsQuery.execute(input)),
  ({ _tag }) => _tag,
)

describe('GetChangedWrittenQuestionsQuery', () => {
  it.effect('lists the changes for a learner of the written part', () => {
    const { entries, layer } = stubs()

    return Effect.gen(function* () {
      expect(yield* GetChangedWrittenQuestionsQuery.execute(input)).toEqual(emptyPage)
      expect(entries).toEqual(['require written', 'find update', 'list'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('reads nothing without access to the written part', () => {
    const { entries, layer } = stubs({ allowed: false })

    return Effect.gen(function* () {
      expect(yield* refusalOf).toBe('PathPermissionDenied')
      expect(entries).toEqual(['require written'])
    }).pipe(Effect.provide(layer))
  })

  it.effect('does not find an update of another path', () => {
    const { entries, layer } = stubs({ exists: false })

    return Effect.gen(function* () {
      expect(yield* refusalOf).toBe('MaterialUpdateNotFound')
      expect(entries).toEqual(['require written', 'find update'])
    }).pipe(Effect.provide(layer))
  })
})
