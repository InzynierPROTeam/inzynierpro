import { CompleteOnboardingPayload } from '@inzpro/api-contracts/modules/preparation/requests'
import {
  ReferenceDocumentCode,
  ReferenceDocumentId,
  statuteDocument,
} from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Option, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { QualificationCatalogueReader } from '~backend/modules/qualifications/application/ports/QualificationCatalogueReader.js'
import { runFixture } from '~backend/testing/RunFixture.js'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

const [specializationId, title] = Schema.decodeUnknownSync(
  Schema.Tuple([Schema.String, Schema.String]),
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

    return path
  }),
)

process.stdout.write(JSON.stringify({ pathId, documentId }))
