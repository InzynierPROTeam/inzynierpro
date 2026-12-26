import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import {
  editionId,
  otherEditionId,
  section,
  sourceEdition,
  warning,
} from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { ReferenceDocumentReader } from '../ports/ReferenceDocumentReader.js'
import { SourceReader } from '../ports/SourceReader.js'
import { ReferenceDocuments } from '../ReferenceDocuments.js'
import * as GetEditionSectionsQuery from './GetEditionSectionsQuery.js'

const sections = [section('art:1'), section('art:1/pkt:1', { parent: 'art:1' }), section('art:2')]

describe('GetEditionSectionsQuery', () => {
  it.effect('lists sections in document order with what is left to review', () => {
    const journal = makeJournal()

    const services = Layer.mergeAll(
      SourceUploadStubs.staffServices(journal),
      Layer.mock(ReferenceDocuments, { requireEdition: () => Effect.succeed(sourceEdition()) }),
      Layer.mock(ReferenceDocumentReader, {
        siblingOrderedEditionSections: () =>
          Effect.succeed(sections.toSorted((a, b) => a.address.length - b.address.length)),
      }),
      Layer.mock(SourceReader, {
        previousStructuredEdition: () =>
          Effect.succeedSome({ id: otherEditionId, effectiveFrom: sourceEdition().effectiveFrom }),
        comparisonRelocations: () => Effect.succeed([]),
      }),
      Layer.mock(EliBuildReader, {
        editionWarnings: () => Effect.succeed([warning(0), warning(1, { handled: true })]),
      }),
    )

    return Effect.gen(function* () {
      const found = yield* GetEditionSectionsQuery.execute({
        actorId: SourceUploadStubs.manager,
        editionId,
      })

      expect(found.sections).toEqual(sections)
      expect(found.previousEditionId).toEqual(Option.some(otherEditionId))
      expect(found.warnings).toEqual([warning(0)])
    }).pipe(Effect.provide(services))
  })

  it.effect('refuses a stranger before reading anything', () => {
    const journal = makeJournal()

    return Effect.gen(function* () {
      const failure = yield* Effect.flip(
        GetEditionSectionsQuery.execute({ actorId: SourceUploadStubs.manager, editionId }),
      )

      expect(failure._tag).toBe('StaffPermissionMissing')
    }).pipe(
      Effect.provide(
        Layer.mergeAll(
          SourceUploadStubs.staffServices(journal, { refusedAtOnce: true }),
          Layer.mock(ReferenceDocuments, {}),
          Layer.mock(ReferenceDocumentReader, {}),
          Layer.mock(SourceReader, {}),
          Layer.mock(EliBuildReader, {}),
        ),
      ),
    )
  })
})
