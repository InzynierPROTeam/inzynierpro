import { describe, expect, it } from '@effect/vitest'
import { contentPublishPermission } from '@inzpro/domain/common/permission'
import {
  GuidelinesVersionId,
  GuidelinesVersionNumber,
} from '@inzpro/domain/modules/guidelines/guidelines'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { Effect, Layer, Option } from 'effect'
import { StaffChanges } from '~backend/modules/staff/public.js'
import { type Journal, makeJournal } from '~backend/testing/Journal.js'

import { guidelinesContent, guidelinesVersion } from '../../testing/GuidelinesSamples.js'
import { GuidelinesChanged } from '../EditorialWorkApplicationErrors.js'
import { GuidelinesReader } from '../ports/GuidelinesReader.js'
import { GuidelinesRepository } from '../ports/GuidelinesRepository.js'
import * as SaveGuidelinesCommand from './SaveGuidelinesCommand.js'

const actorId = UserId.make('0190a000-0000-7000-8000-000000000001')
const versionId = GuidelinesVersionId.make('0190a000-0000-7000-8000-000000000002')

const changes = (journal: Journal) =>
  Layer.mock(StaffChanges)({
    perform: (_actorId, permission, operation, changeOf) =>
      journal.note(`check ${permission}`).pipe(
        Effect.andThen(operation),
        Effect.tap(result => journal.note(`activity ${changeOf(result).operation}`)),
      ),
  })

const storing = (journal: Journal, latest: number | null) =>
  Layer.mergeAll(
    journal.transaction,
    changes(journal),
    Layer.mock(GuidelinesRepository)({
      latestNumber: () =>
        Effect.succeed(
          Option.map(Option.fromNullOr(latest), number => GuidelinesVersionNumber.make(number)),
        ),
      add: version => journal.note(`add ${version.number}`).pipe(Effect.as(versionId)),
    }),
    Layer.mock(GuidelinesReader)({
      find: ({ number }) => Effect.succeedSome(guidelinesVersion(number)),
    }),
  )

const request = {
  actorId,
  kind: 'general' as const,
  baseNumber: GuidelinesVersionNumber.make(2),
  content: guidelinesContent('Nowe zasady'),
  changeNote: 'Doprecyzowanie',
}

describe('SaveGuidelinesCommand', () => {
  it.effect('saves the next version for a publisher and records the activity', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const saved = yield* SaveGuidelinesCommand.execute(request)

      expect(saved.number).toBe(3)
      expect(journal.entries).toEqual([
        'begin',
        `check ${contentPublishPermission}`,
        'add 3',
        'activity save_editorial_guidelines',
        'commit',
      ])
    }).pipe(Effect.provide(storing(journal, 2)))
  })

  it.effect('saves the first version when there is none', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const saved = yield* SaveGuidelinesCommand.execute({ ...request, baseNumber: null })

      expect(saved.number).toBe(1)
    }).pipe(Effect.provide(storing(journal, null)))
  })

  it.effect('refuses to replace a version the editor has not seen', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      expect(yield* Effect.flip(SaveGuidelinesCommand.execute(request))).toBeInstanceOf(
        GuidelinesChanged,
      )
      expect(journal.entries).toEqual(['begin', `check ${contentPublishPermission}`, 'rollback'])
    }).pipe(Effect.provide(storing(journal, 3)))
  })
})
