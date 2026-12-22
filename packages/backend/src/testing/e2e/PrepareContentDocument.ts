import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { attachPathDocument } from '~api/modules/learning-content/application/attach-path-document.command.js'
import { LearningContentRepository } from '~api/modules/learning-content/application/learning-content.repository.js'

import { fixtureReferenceDocument } from './content-fixtures.js'
import { seededFixturePath } from './preparation-fixtures.js'
import { technicalConfiguration } from './preparation.js'
import { runFixture } from './run-fixture.js'

const [specializationId, title] = Schema.decodeUnknownSync(
  Schema.Tuple([Schema.String, Schema.String]),
)(process.argv.slice(2))

const { pathId } = await seededFixturePath({ ...technicalConfiguration, specializationId })
const documentId = ReferenceDocumentId.make(SecureRandom.uuidV7Unsafe())

await runFixture(
  Effect.gen(function* () {
    const learningContentRepository = yield* LearningContentRepository

    yield* learningContentRepository.createDocument(fixtureReferenceDocument(documentId, title))
    yield* attachPathDocument(pathId, documentId)
  }),
)

process.stdout.write(JSON.stringify({ pathId, documentId }))
