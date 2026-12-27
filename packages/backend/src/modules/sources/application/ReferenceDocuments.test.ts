import { describe, expect, it } from '@effect/vitest'
import { Effect, Layer, Option } from 'effect'

import {
  documentId,
  editionId,
  learner,
  pathId,
  publishedDocument,
  section,
  sourceEdition,
} from '../testing/SourceSamples.js'
import { ReferenceDocumentReader } from './ports/ReferenceDocumentReader.js'
import { SourceReader } from './ports/SourceReader.js'
import { ReferenceDocuments } from './ReferenceDocuments.js'

const reading = (input: {
  readonly availability?: 'full_content' | 'pdf_only'
  readonly missing?: boolean
}) =>
  ReferenceDocuments.layer.pipe(
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(ReferenceDocumentReader, {
          pathDocument: () =>
            Effect.succeed(
              input.missing
                ? Option.none()
                : Option.some(
                    publishedDocument({ availability: input.availability ?? 'full_content' }),
                  ),
            ),
          documentsExist: ids => Effect.succeed(ids.length === 1),
          editionSectionsAt: () => Effect.succeed([section('art:1')]),
          siblingOrderedEditionSections: () => Effect.succeed([section('art:2')]),
        }),
        Layer.mock(SourceReader, {
          edition: () =>
            Effect.succeed(input.missing ? Option.none() : Option.some(sourceEdition())),
        }),
      ),
    ),
  )

const code = publishedDocument().code

const failureOf = <A, E extends { readonly _tag: string }, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.as('none'),
    Effect.catch(error => Effect.succeed(error._tag)),
  )

describe('ReferenceDocuments', () => {
  it.effect.each([
    { situation: 'full content', input: {}, failure: 'none' },
    {
      situation: 'a PDF only',
      input: { availability: 'pdf_only' as const },
      failure: 'ReferenceDocumentTextUnavailable',
    },
    { situation: 'nothing', input: { missing: true }, failure: 'ReferenceDocumentNotFound' },
  ])('requires full content of a path document: $situation', ({ input, failure }) =>
    Effect.gen(function* () {
      const referenceDocuments = yield* ReferenceDocuments
      const reading = referenceDocuments.requireFullContent(learner, pathId, code, Option.none())

      expect(yield* failureOf(reading)).toBe(failure)
    }).pipe(Effect.provide(reading(input))),
  )

  it.effect('requires an edition that exists', () =>
    Effect.gen(function* () {
      const referenceDocuments = yield* ReferenceDocuments

      expect(yield* failureOf(referenceDocuments.requireEdition(editionId))).toBe(
        'ReferenceDocumentNotFound',
      )
    }).pipe(Effect.provide(reading({ missing: true }))),
  )

  it.effect('answers for the documents and sections it is asked about', () =>
    Effect.gen(function* () {
      const referenceDocuments = yield* ReferenceDocuments

      expect(yield* referenceDocuments.exist([documentId])).toBe(true)
      expect(yield* referenceDocuments.sectionsAt(editionId, [])).toEqual([section('art:1')])
      expect(yield* referenceDocuments.siblingOrderedSections(editionId)).toEqual([
        section('art:2'),
      ])
    }).pipe(Effect.provide(reading({}))),
  )
})
