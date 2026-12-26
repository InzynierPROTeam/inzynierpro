import { describe, expect, it } from '@effect/vitest'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  type ContentAvailability,
  editorialConsolidationText,
  fullContentAvailability,
  metadataOnlyAvailability,
  pdfOnlyAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Effect, Exit, Option } from 'effect'

import { day, sourceEdition } from '../../testing/SourceSamples.js'
import type { SourceEdition } from '../SourceModel.js'
import {
  requireConsistentFile,
  requireDraft,
  requirePublishable,
  requireStructure,
  type FileSettings,
  type PublicationState,
} from './EditionRules.js'

const pdf = Option.some(ContentAssetId.make('0198a000-0000-7000-8000-000000000001'))

const none = Option.none<ContentAssetId>()

const succeeds = <A, E>(rule: Effect.Effect<A, E>) => Effect.map(Effect.exit(rule), Exit.isSuccess)

describe('requireConsistentFile', () => {
  it.effect.each<FileSettings & { readonly ok: boolean }>([
    { availability: metadataOnlyAvailability, pdfAssetId: none, downloadable: false, ok: true },
    { availability: metadataOnlyAvailability, pdfAssetId: pdf, downloadable: true, ok: false },
    { availability: pdfOnlyAvailability, pdfAssetId: none, downloadable: false, ok: false },
    { availability: pdfOnlyAvailability, pdfAssetId: pdf, downloadable: true, ok: true },
    { availability: fullContentAvailability, pdfAssetId: none, downloadable: false, ok: true },
    { availability: fullContentAvailability, pdfAssetId: none, downloadable: true, ok: false },
  ])('accepts a file that matches $availability: $ok', ({ ok, ...settings }) =>
    Effect.gen(function* () {
      expect(yield* succeeds(requireConsistentFile(settings))).toBe(ok)
    }),
  )
})

describe('requireStructure', () => {
  it.effect.each<{
    readonly availability: ContentAvailability
    readonly structured: boolean
    readonly ok: boolean
  }>([
    { availability: fullContentAvailability, structured: false, ok: false },
    { availability: fullContentAvailability, structured: true, ok: true },
    { availability: pdfOnlyAvailability, structured: false, ok: true },
  ])('asks full content for sections: $availability, $structured', row =>
    Effect.gen(function* () {
      expect(yield* succeeds(requireStructure(row.availability, row.structured))).toBe(row.ok)
    }),
  )
})

describe('requireDraft', () => {
  it.effect('accepts only an edition that is not published', () =>
    Effect.gen(function* () {
      const published = sourceEdition({ publishedAt: Option.some(day('2025-01-01')) })

      expect(yield* succeeds(requireDraft(sourceEdition()))).toBe(true)
      expect(yield* succeeds(requireDraft(published))).toBe(false)
    }),
  )
})

describe('requirePublishable', () => {
  const edition = sourceEdition({ availability: fullContentAvailability })

  const state = {
    fromReview: false,
    builtFromEli: false,
    hasOpenWarning: false,
    structured: true,
  }

  const amended = sourceEdition({
    availability: fullContentAvailability,
    amendingProvisions: ['DU/2024/1 art. 2'],
    textKind: editorialConsolidationText,
  })

  it.effect.each<{
    readonly situation: string
    readonly edition: SourceEdition
    readonly state: PublicationState
    readonly ok: boolean
  }>([
    { situation: 'a hand-made edition', edition, state, ok: true },
    {
      situation: 'a reviewed ELI edition',
      edition: amended,
      state: { ...state, fromReview: true, builtFromEli: true },
      ok: true,
    },
    {
      situation: 'an ELI edition published without review',
      edition,
      state: { ...state, builtFromEli: true },
      ok: false,
    },
    {
      situation: 'a hand-made edition sent through review',
      edition,
      state: { ...state, fromReview: true },
      ok: false,
    },
    {
      situation: 'amendments on a plain text',
      edition: { ...amended, textKind: edition.textKind },
      state,
      ok: false,
    },
    {
      situation: 'a consolidation without amendments',
      edition: { ...edition, textKind: editorialConsolidationText },
      state,
      ok: false,
    },
    { situation: 'an open warning', edition, state: { ...state, hasOpenWarning: true }, ok: false },
    {
      situation: 'full content without sections',
      edition,
      state: { ...state, structured: false },
      ok: false,
    },
  ])('decides on $situation', row =>
    Effect.gen(function* () {
      expect(yield* succeeds(requirePublishable(row.edition, row.state))).toBe(row.ok)
    }),
  )
})
