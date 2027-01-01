import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  DocumentEditionId,
  fullContentAvailability,
  officialConsolidatedText,
} from '@inzpro/domain/modules/learning-content/document-edition'
import {
  DocumentSectionAddress,
  SectionPosition,
} from '@inzpro/domain/modules/learning-content/document-section-address'
import { inForceSection } from '@inzpro/domain/modules/learning-content/document-section-status'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { QualificationCatalogueReader } from '~backend/modules/qualifications/application/ports/QualificationCatalogueReader.js'
import { runFixture } from '~backend/testing/RunFixture.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

const [specializationId, title, article] = Schema.decodeUnknownSync(
  Schema.Tuple([Schema.String, Schema.String, Schema.String]),
)(process.argv.slice(2))

const documentId = ReferenceDocumentId.make(SecureRandom.uuidV7Unsafe())

const { id: pathId } = await runFixture(
  Effect.gen(function* () {
    const qualificationCatalogueReader = yield* QualificationCatalogueReader

    const config = yield* Schema.decodeEffect(CompleteOnboardingPayload)({
      specializationId,
      qualificationKindId: '70000000-0000-7000-8000-000000000001',
      qualificationScopeId: '80000000-0000-7000-8000-000000000001',
      accessScope: 'both',
      examSessionId: '90000000-0000-7000-8000-000000000001',
      oralExamDate: null,
    })

    const path = yield* Effect.flatMap(
      qualificationCatalogueReader.resolve(config),
      Option.match({
        onNone: () => Effect.die(new Error('Missing seeded fixture path')),
        onSome: Effect.succeed,
      }),
    )

    yield* SourceFixtures.createDocument({
      id: documentId,
      kind: statuteDocument,
      code: ReferenceDocumentCode.make(`test-${documentId}`),
      abbreviation: 'TEST',
      title,
      description: Option.none(),
    })

    yield* SourceFixtures.attachPathDocument(path.id, documentId)

    if (article) {
      const address = DocumentSectionAddress.make('art:1')
      const id = DocumentEditionId.make(SecureRandom.uuidV7Unsafe())
      yield* SourceFixtures.createEdition({
        id,
        documentId,
        label: `Edition ${id}`,
        textKind: officialConsolidatedText,
        effectiveFrom: DateTime.makeUnsafe('2025-01-01T00:00:00.000Z'),
        externalUrl: 'https://example.org/act',
        pdfAssetId: Option.none(),
        availability: fullContentAvailability,
        downloadable: false,
        published: false,
      })
      yield* SourceFixtures.saveSectionContent({
        editionId: id,
        address,
        parentAddress: Option.none(),
        position: SectionPosition.make(1),
        title: Option.none(),
        marker: Option.none(),
        status: inForceSection,
        content: Option.some(paragraphs(article)),
      })

      yield* SourceFixtures.publishEdition(id)
      yield* SourceFixtures.makeCurrentEdition(documentId, id)
    }

    return path
  }),
)

process.stdout.write(JSON.stringify({ pathId, documentId }))
