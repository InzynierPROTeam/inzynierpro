import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer } from 'effect'
import { SyllabusReviewItems, SyllabusReviewWork } from '~backend/modules/editorial-work/public.js'
import { DocumentQuestionPaths } from '~backend/modules/learning-content/public.js'
import { SyllabusRefused, SyllabusConfirmation } from '~backend/modules/sources/public.js'
import { syllabusEditionId } from '~backend/modules/sources/testing/SyllabusSamples.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  actorId,
  editions,
  itemId,
  refusalOf,
  sourceEditorialStubs,
} from '../testing/SourceEditorialStubs.js'
import { plannedPath } from '../testing/SyllabusReviewSamples.js'
import * as ConfirmSyllabusReviewCommand from './ConfirmSyllabusReviewCommand.js'

const confirm = ConfirmSyllabusReviewCommand.execute({ actorId, itemId })

const confirmed = {
  ...plannedPath,
  editionChanges: [editions],
  registeredDocumentIds: plannedPath.addedDocumentIds,
}

const stubs = ({ permitted = true, blocked = false } = {}) => {
  const { entries, layer } = sourceEditorialStubs({ permitted })
  const { entries: effects, note } = makeJournal()

  return {
    entries,
    effects,
    layer: Layer.mergeAll(
      layer,
      Layer.mock(SyllabusReviewItems)({ editionOf: () => Effect.succeed(syllabusEditionId) }),
      Layer.mock(SyllabusReviewWork)({
        finish: () => note('finish review'),
      }),
      Layer.mock(SyllabusConfirmation)({
        confirm: () =>
          blocked
            ? Effect.fail(new SyllabusRefused({ reason: 'blockedReview' }))
            : note('confirm').pipe(Effect.as({ paths: [confirmed, confirmed] })),
      }),
      Layer.mock(DocumentQuestionPaths)({ assign: () => note('assign questions') }),
    ),
  }
}

describe('ConfirmSyllabusReviewCommand', () => {
  it.effect('assigns questions, checks each edition change once and closes the review', () => {
    const { entries, effects, layer } = stubs()

    return Effect.gen(function* () {
      yield* confirm

      expect(effects).toEqual(['confirm', 'assign questions', 'assign questions', 'finish review'])
      expect(entries).toEqual([
        'begin',
        'lock staff access',
        'require work_items:handle',
        'compare',
        'register 1',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('changes nothing while the review is blocked', () => {
    const { entries, effects, layer } = stubs({ blocked: true })

    return Effect.gen(function* () {
      expect(yield* refusalOf(confirm)).toBe('SyllabusRefused')
      expect(effects).toEqual([])
      expect(entries.at(-1)).toBe('rollback')
    }).pipe(Effect.provide(layer))
  })

  it.effect('changes nothing without the permission', () => {
    const { effects, layer } = stubs({ permitted: false })

    return Effect.gen(function* () {
      expect(yield* refusalOf(confirm)).toBe('StaffPermissionMissing')
      expect(effects).toEqual([])
    }).pipe(Effect.provide(layer))
  })
})
