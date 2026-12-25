import { describe, expect, it } from '@effect/vitest'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Layer, Option } from 'effect'

import { idOf, itemIdOf, question } from '../testing/WorkItemSamples.js'
import { ReferenceCheckReader } from './ports/ReferenceCheckReader.js'
import { ReferenceCheckRecords } from './ReferenceCheckRecords.js'

const reading = ReferenceCheckRecords.layer.pipe(
  Layer.provide(
    Layer.mock(ReferenceCheckReader)({
      find: () => Effect.succeedNone,
      isRevisionCurrent: () => Effect.succeed(true),
      essentialAddresses: () => Effect.succeed([]),
      decisions: () => Effect.succeed([]),
      verification: () => Effect.succeedNone,
    }),
  ),
)

const editions = {
  fromEditionId: DocumentEditionId.make(idOf(30)),
  toEditionId: DocumentEditionId.make(idOf(31)),
}

describe('ReferenceCheckRecords', () => {
  it.effect('answers what the reader holds', () =>
    Effect.gen(function* () {
      const referenceCheckRecords = yield* ReferenceCheckRecords

      const affected = {
        questionKind: question.type,
        questionId: question.targetId,
        revisionId: idOf(60),
      }

      expect(yield* referenceCheckRecords.find(itemIdOf(1))).toEqual(Option.none())
      expect(yield* referenceCheckRecords.isRevisionCurrent(affected)).toBe(true)
      expect(
        yield* referenceCheckRecords.essentialAddresses(
          ReferenceDocumentId.make(idOf(40)),
          idOf(60),
        ),
      ).toEqual([])
      expect(yield* referenceCheckRecords.decisions(editions)).toEqual([])
      expect(yield* referenceCheckRecords.verification(itemIdOf(1))).toEqual(Option.none())
    }).pipe(Effect.provide(reading)),
  )
})
