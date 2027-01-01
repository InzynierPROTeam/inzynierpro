import { expect } from '@effect/vitest'
import type { DraftReference } from '@inzpro/api-contracts/modules/learning-content/requests'
import { ContentAssetId } from '@inzpro/domain/modules/learning-content/content-asset'
import {
  DocumentPageNumber,
  type DocumentEditionId,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { QuestionReferencePosition } from '@inzpro/domain/modules/learning-content/question-reference'
import { substantiveChange } from '@inzpro/domain/modules/learning-content/question-revision'
import {
  ReferenceDocumentCode,
  type ReferenceDocumentId,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Array as Arr, Effect, Option, Order, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { section } from '~backend/modules/sources/testing/SourceSamples.js'
import * as SourceWorld from '~backend/modules/sources/testing/SourceWorld.js'
import { PdfAsset } from '~backend/runtime/storage/StoredFileModel.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import * as Editors from './Editors.js'
import * as QuestionDrivers from './QuestionDrivers.js'

const cite = (
  documentId: ReferenceDocumentId,
  address: string | null,
  { page = null, isCritical = true }: { page?: number | null; isCritical?: boolean } = {},
): DraftReference => ({
  documentId,
  address: address === null ? null : DocumentSectionAddress.make(address),
  page: page === null ? null : DocumentPageNumber.make(page),
  kind: 'direct_basis',
  isCritical,
})

const checkedAgainst = (editionId: DocumentEditionId, ...reasonings: Array<string>) => ({
  kind: 'sources' as const,
  references: reasonings.map((reasoning, index) => ({
    position: QuestionReferencePosition.make(index + 1),
    editionId,
    reasoning,
  })),
})

const evidence = (revision: {
  readonly verification: unknown
  readonly references: ReadonlyArray<{
    readonly position: number
    readonly verification: { readonly reasoning: string } | null
  }>
}) => ({
  verified: revision.verification !== null,
  reasonings: Arr.sortWith(revision.references, reference => reference.position, Order.Number).map(
    reference => reference.verification?.reasoning ?? null,
  ),
})

const drafts = Effect.gen(function* () {
  const { client } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const { documentId, editionId } = yield* Editors.citedUnit(pathId)
  const categoryId = yield* Editors.oralCategoryOn(pathId)
  const references = [cite(documentId, 'art:1'), cite(documentId, 'art:2')]

  const questions = [
    yield* QuestionDrivers.writtenDraft(client, documentId, references),
    yield* QuestionDrivers.oralDraft(client, categoryId, references),
  ]

  return { client, pathId, documentId, editionId, categoryId, questions }
})

const storedDocument = Effect.fnUntraced(function* (pageCount: Option.Option<number>) {
  const secureRandom = yield* SecureRandom.SecureRandom
  const storedFiles = yield* StoredFiles
  const id = yield* secureRandom.uuidV7()
  const documentId = yield* SourceWorld.storedDocument(ReferenceDocumentCode.make(`whole-${id}`))

  const assetId = ContentAssetId.make(yield* secureRandom.uuidV7())

  if (Option.isSome(pageCount)) {
    const asset = yield* Schema.decodeEffect(PdfAsset)({
      id: assetId,
      storageKey: `probe/whole/${assetId}`,
      mediaType: 'application/pdf',
      size: 10,
      pageCount: pageCount.value,
    })

    yield* storedFiles.add(asset)
  }

  const editionId = yield* SourceWorld.storedEdition(documentId, {
    availability: 'full_content',
    pdfAssetId: Option.as(pageCount, assetId),
  })

  yield* SourceFixtures.publishEdition(editionId)
  yield* SourceFixtures.makeCurrentEdition(documentId, editionId)
  yield* SourceFixtures.attachPathDocument(yield* Editors.defaultPath, documentId)

  return { documentId, editionId }
})

integration('the verification of a draft', shared => {
  shared.layer(Editors.editingRuntime)(it => {
    it.effect('records each essential reference and is forgotten on save and on a new draft', () =>
      Effect.gen(function* () {
        const { editionId, questions } = yield* drafts
        const verification = checkedAgainst(editionId, 'Pierwsze.', 'Drugie.')
        const forgotten = { verified: false, reasonings: [null, null] }

        for (const question of questions) {
          yield* question.verify(question.version, verification)

          const revision = yield* question.revision()
          expect(revision.review).toMatchObject({ origin: 'admin', clientId: null })
          expect(evidence(revision)).toEqual({
            verified: true,
            reasonings: ['Pierwsze.', 'Drugie.'],
          })

          const saved = yield* question.save(question.version)
          const unverified = yield* Effect.flip(question.publish(saved.version))

          expect(unverified._tag).toMatch(/DraftNotVerified$/)
          expect(evidence(yield* question.revision())).toEqual(forgotten)

          yield* question.verify(saved.version, verification)
          yield* question.publish(saved.version)

          const opened = yield* question.open

          const uncopied = yield* Effect.flip(
            question.publish(opened.version, substantiveChange, opened.revisionId),
          )

          expect(uncopied._tag).toMatch(/DraftNotVerified$/)
          expect(evidence(yield* question.revision(opened.revisionId))).toEqual(forgotten)
        }
      }),
    )

    it.effect('refuses a reference that is not located or not in the current edition', () =>
      Effect.gen(function* () {
        const { client, documentId, editionId } = yield* drafts
        const pdf = yield* storedDocument(Option.some(3))
        const bare = yield* storedDocument(Option.none())

        const refusalOf = Effect.fnUntraced(function* (
          reference: DraftReference,
          edition: DocumentEditionId,
        ) {
          const question = yield* QuestionDrivers.writtenDraft(client, reference.documentId, [
            reference,
          ])

          return yield* question
            .verify(question.version, checkedAgainst(edition, 'Sprawdzone.'))
            .pipe(
              Effect.as('verified'),
              Effect.catch(error => Effect.succeed(error._tag)),
            )
        })

        expect([
          yield* refusalOf(cite(documentId, null), editionId),
          yield* refusalOf(cite(pdf.documentId, null), pdf.editionId),
          yield* refusalOf(cite(documentId, 'art:9'), editionId),
          yield* refusalOf(cite(pdf.documentId, null, { page: 4 }), pdf.editionId),
          yield* refusalOf(cite(pdf.documentId, null, { page: 3 }), pdf.editionId),
          yield* refusalOf(cite(bare.documentId, null), bare.editionId),
        ]).toEqual([
          'QuestionReferenceUnlocated',
          'QuestionReferenceUnlocated',
          'QuestionReferenceUnavailable',
          'QuestionReferenceUnavailable',
          'verified',
          'verified',
        ])
      }),
    )

    it.effect('has to be repeated before publishing once a checked edition is replaced', () =>
      Effect.gen(function* () {
        const { documentId, editionId, questions } = yield* drafts

        for (const question of questions) {
          yield* question.verify(question.version, checkedAgainst(editionId, 'Raz.', 'Dwa.'))
        }

        const replacement = yield* SourceWorld.storedEdition(documentId, {
          availability: 'full_content',
        })

        yield* SourceWorld.storedSections(replacement, [section('art:1'), section('art:2')])
        yield* SourceFixtures.publishEdition(replacement)
        yield* SourceFixtures.makeCurrentEdition(documentId, replacement)

        for (const question of questions) {
          const refused = yield* Effect.flip(question.publish(question.version))

          expect(refused._tag).toBe('DraftVerificationOutdated')

          yield* question.verify(question.version, checkedAgainst(replacement, 'Raz.', 'Dwa.'))
          yield* question.publish(question.version)
        }
      }),
    )

    it.effect('asks only about the essential references', () =>
      Effect.gen(function* () {
        const { client, documentId, editionId } = yield* drafts

        const question = yield* QuestionDrivers.writtenDraft(client, documentId, [
          cite(documentId, 'art:1'),
          cite(documentId, null, { isCritical: false }),
        ])

        yield* question.verify(question.version, checkedAgainst(editionId, 'Sprawdzone.'))

        expect(evidence(yield* question.revision())).toEqual({
          verified: true,
          reasonings: ['Sprawdzone.', null],
        })
      }),
    )
  })
})
