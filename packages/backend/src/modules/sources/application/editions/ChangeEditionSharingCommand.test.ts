import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { makeJournal } from '~backend/testing/Journal.js'

import * as EditionStubs from '../../testing/EditionStubs.js'
import { day, editionId, sourceEdition } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as ChangeEditionSharingCommand from './ChangeEditionSharingCommand.js'

const { manager } = SourceUploadStubs

describe('ChangeEditionSharingCommand', () => {
  it.effect.each([
    {
      situation: 'a draft gets full content before its text',
      published: false,
      structured: false,
      shared: true,
    },
    {
      situation: 'a published edition has sections',
      published: true,
      structured: true,
      shared: true,
    },
    {
      situation: 'a published edition has no sections',
      published: true,
      structured: false,
      shared: false,
    },
  ])('decides when $situation', ({ published, structured, shared }) => {
    const journal = makeJournal()
    const publishedAt = published ? Option.some(day('2025-02-01')) : Option.none()

    const services = Layer.mergeAll(
      journal.transaction,
      SourceUploadStubs.staffServices(journal),
      EditionStubs.storedEdition(journal, Option.some(sourceEdition({ publishedAt }))),
      Layer.mock(StoredFiles, {}),
      Layer.mock(SourceReader, { hasSections: () => Effect.succeed(structured) }),
    )

    return Effect.gen(function* () {
      yield* Effect.exit(
        ChangeEditionSharingCommand.execute({
          actorId: manager,
          editionId,
          sharing: { availability: 'full_content', downloadable: false },
        }),
      )

      expect(journal.entries.includes(`share ${editionId} as full_content`)).toBe(shared)
      expect(journal.entries.at(-1)).toBe(shared ? 'commit' : 'rollback')
    }).pipe(Effect.provide(services))
  })
})
