import type { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Option } from 'effect'
import { QualificationPaths } from '~backend/modules/qualifications/public.js'
import * as Search from '~backend/modules/search/layers.js'
import { SearchIndex } from '~backend/modules/search/public.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'

import type {
  ReferenceDocument,
  DocumentEdition,
  DocumentSectionContent,
  SectionRelocation,
} from './SourceFixtureModels.js'
import { type ScopeVersionFixture, write as run } from './SourceFixtureStatements.js'

export const createDocument = (document: ReferenceDocument) =>
  run(statements => statements.addDocument(document))

export const createEdition = (edition: DocumentEdition) =>
  run(statements => statements.addEdition(edition))

export const saveSectionContent = (section: DocumentSectionContent) =>
  run(statements => statements.saveSectionContent(section))

export const limitEditionToMetadata = (editionId: DocumentEditionId) =>
  run(statements => statements.limitEditionToMetadata(editionId))

export const publishEdition = (editionId: DocumentEditionId) =>
  run(statements => statements.publishEdition(editionId))

export const recordSectionRelocation = (relocation: SectionRelocation) =>
  run(statements => statements.addSectionRelocation(relocation))

export const backdateSectionRelocation = (
  editionId: DocumentEditionId,
  fromAddress: DocumentSectionAddress,
) => run(statements => statements.backdateSectionRelocation({ editionId, fromAddress }))

export const makeCurrentEdition = (documentId: ReferenceDocumentId, editionId: DocumentEditionId) =>
  run(statements => statements.makeCurrentEdition({ documentId, editionId })).pipe(
    Effect.andThen(SearchIndex.use(index => index.edition(documentId))),
    Effect.provide(Search.adapters),
  )

export const createEliBuild = (build: { identifier: EliIdentifier; actorId: UserId }) =>
  run(statements =>
    statements.addEliBuild({ identifier: build.identifier, actorId: Option.some(build.actorId) }),
  )

export const createSyllabusInterpretation = (authorId: UserId) =>
  run(statements => statements.addSyllabusInterpretation(authorId))

export const narrowPathScope = (pathId: QualificationPathId, documentId: ReferenceDocumentId) =>
  run(statements => statements.addScopeVersionWithout({ pathId, documentId }))

export const limitPathScope = (pathId: QualificationPathId, documentId: ReferenceDocumentId) =>
  run(statements => statements.addScopeVersionLimiting({ pathId, documentId }))

export const findBuildFailure = (buildId: EliBuildId) =>
  run(statements => statements.findBuildFailure(buildId))

export const attachPathDocument = Effect.fn('Testing.SourceFixtures.attachPathDocument')(function* (
  pathId: QualificationPathId,
  documentId: ReferenceDocumentId,
) {
  const transaction = yield* Transaction
  const qualificationPaths = yield* QualificationPaths

  return yield* transaction.run(
    Effect.gen(function* () {
      yield* qualificationPaths.lockExclusive(pathId)
      yield* run(statements =>
        statements.registerDocument({ qualificationPathId: pathId, documentId }),
      )
      yield* run(statements => statements.ensureScopeVersion(pathId))
      yield* run(statements => statements.appendToEveryScope({ pathId, documentId }))
    }),
  )
})

export const addScopeVersion = (version: typeof ScopeVersionFixture.Type) =>
  run(statements => statements.addScopeVersion(version))
