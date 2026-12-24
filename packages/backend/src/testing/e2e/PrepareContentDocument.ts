import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import * as SourceFixtures from '~backend/testing/SourceFixtures.js'

import { fixtureReferenceDocument } from '../legacy/ContentFixtures.js'
import { technicalConfiguration } from '../legacy/Preparation.js'
import { seededFixturePath } from '../legacy/PreparationFixtures.js'
import { runFixture } from '../legacy/RunFixture.js'

const [specializationId, title] = Schema.decodeUnknownSync(
  Schema.Tuple([Schema.String, Schema.String]),
)(process.argv.slice(2))

const { pathId } = await seededFixturePath({ ...technicalConfiguration, specializationId })
const documentId = ReferenceDocumentId.make(SecureRandom.uuidV7Unsafe())

await runFixture(
  Effect.gen(function* () {
    yield* SourceFixtures.createDocument(fixtureReferenceDocument(documentId, title))
    yield* SourceFixtures.attachPathDocument(pathId, documentId)
  }),
)

process.stdout.write(JSON.stringify({ pathId, documentId }))
