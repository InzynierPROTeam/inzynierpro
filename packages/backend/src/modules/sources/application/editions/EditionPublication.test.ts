import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  buildId,
  day,
  editionId,
  otherEditionId,
  pdfAssetId,
  sourceDocument,
  sourceEdition,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EditionRepository } from '../ports/EditionRepository.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import { EditionPublication } from './EditionPublication.js'

const { manager } = SourceUploadStubs

const publishing = (input: {
  readonly edition?: ReturnType<typeof sourceEdition>
  readonly built?: boolean
  readonly current?: typeof editionId
  readonly revoked?: boolean
}) => {
  const journal = makeJournal()

  const services = EditionPublication.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        SourceUploadStubs.staffServices(journal, {
          revokedMeanwhile: input.revoked ?? false,
        }),
        Layer.mock(ReferenceDocuments, {
          requireEdition: () => Effect.succeed(input.edition ?? sourceEdition()),
        }),
        Layer.mock(EditionRepository, {
          lockEdition: () => journal.note('lock edition'),
          publish: id => journal.note(`publish ${id}`),
          makeCurrent: (_, id) => journal.note(`current ${id}`),
        }),
        Layer.mock(EliBuildReader, {
          firstEditionBuild: () =>
            Effect.succeed(input.built ? Option.some(buildId) : Option.none()),
          hasOpenWarning: () => Effect.succeed(false),
        }),
        Layer.mock(SourceReader, {
          hasSections: () => Effect.succeed(false),
          find: () =>
            Effect.succeedSome(
              sourceDocument({ currentEditionId: Option.fromUndefinedOr(input.current) }),
            ),
        }),
        Layer.mock(StoredFiles, { pdf: () => Effect.succeedNone }),
      ),
    ),
  )

  const call = (operation: 'publish' | 'publishReviewed' | 'makeCurrent') =>
    Effect.flatMap(EditionPublication, publication => {
      const called: Effect.Effect<unknown, { readonly _tag: string }> = publication[operation](
        manager,
        editionId,
      )

      return called
    }).pipe(
      Effect.as('done'),
      Effect.catch(error => Effect.succeed(error._tag)),
      Effect.provide(services),
    )

  return { journal, services, call }
}

describe('EditionPublication', () => {
  it.effect('publishes a locked draft and records it', () => {
    const { journal, call } = publishing({})

    return Effect.gen(function* () {
      expect(yield* call('publish')).toBe('done')
      expect(journal.entries).toEqual([
        `lock sources:manage of ${manager}`,
        'lock edition',
        `publish ${editionId}`,
        `activity publish_edition ${editionId}`,
      ])
    })
  })

  it.effect('publishes an ELI edition only from review', () => {
    const { journal, call } = publishing({ built: true })

    return Effect.gen(function* () {
      expect(yield* call('publish')).toBe('SourceConflict')
      expect(yield* call('publishReviewed')).toBe('done')
      expect(journal.entries.at(-1)).toBe(`activity publish_reviewed_edition ${editionId}`)
    })
  })

  it.effect.each([
    {
      situation: 'an edition already published',
      input: { edition: sourceEdition({ publishedAt: Option.some(day('2025-01-02')) }) },
      failure: 'SourceConflict',
    },
    {
      situation: 'an edition whose file is gone',
      input: { edition: sourceEdition({ pdfAssetId: Option.some(pdfAssetId) }) },
      failure: 'SourceConflict',
    },
    {
      situation: 'a permission revoked meanwhile',
      input: { revoked: true },
      failure: 'StaffPermissionMissing',
    },
  ])('does not publish $situation', ({ input, failure }) => {
    const { journal, call } = publishing(input)

    return Effect.gen(function* () {
      expect(yield* call('publish')).toBe(failure)
      expect(journal.entries).not.toContain(`publish ${editionId}`)
    })
  })

  it.effect.each([
    { current: otherEditionId, previous: Option.some(otherEditionId) },
    { current: editionId, previous: Option.none() },
    { current: undefined, previous: Option.none() },
  ])('makes a published edition current and names the one it replaces', row => {
    const { journal, services } = publishing({
      edition: sourceEdition({ publishedAt: Option.some(day('2025-01-02')) }),
      current: row.current,
    })

    return Effect.gen(function* () {
      const editionPublication = yield* EditionPublication

      expect(yield* editionPublication.makeCurrent(manager, editionId)).toEqual(row.previous)
      expect(journal.entries).toContain(`current ${editionId}`)
    }).pipe(Effect.provide(services))
  })

  it.effect('does not make a draft current', () => {
    const { call } = publishing({})

    return Effect.gen(function* () {
      expect(yield* call('makeCurrent')).toBe('SourceConflict')
    })
  })
})
