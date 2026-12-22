import { pdfMediaType } from '@inzpro/domain/modules/learning-content/content-asset'
import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SourceReader } from '../application/SourceReader.js'
import { makeSourceLookups, makeSourceStatements } from './SourceStatements.js'

export const layer = Layer.effect(
  SourceReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSourceStatements(sql)
    const lookups = makeSourceLookups(sql)

    return SourceReader.of({
      hasRelocation: Effect.fn('SourceReader.hasRelocation')(function* (editionId, fromAddress) {
        return Option.isSome(yield* statements.firstRelocation({ editionId, fromAddress }))
      }, InfrastructureError.wrap('SourceReader')),
      relocations: Effect.fn('SourceReader.relocations')(function* (id, request) {
        return yield* statements.paginateRelocations(id, request)
      }, InfrastructureError.wrap('SourceReader')),
      recordedRelocations: Effect.fn('SourceReader.recordedRelocations')(
        (fromEditionId, toEditionId) =>
          statements
            .recordedRelocations({ fromEditionId, toEditionId })
            .pipe(InfrastructureError.wrap('SourceReader')),
      ),
      comparisonRelocations: Effect.fn('SourceReader.comparisonRelocations')(function* (id) {
        return yield* statements.comparisonRelocations(id)
      }, InfrastructureError.wrap('SourceReader')),
      firstEditionBuild: Effect.fn('SourceReader.firstEditionBuild')(id =>
        statements
          .firstEditionBuild(id)
          .pipe(Effect.map(Option.map(row => row.id)), InfrastructureError.wrap('SourceReader')),
      ),
      warningReport: Effect.fn('SourceReader.warningReport')(function* (id, buildId) {
        return Option.flatMap(yield* statements.warningReport({ id, buildId }), row => row.report)
      }, InfrastructureError.wrap('SourceReader')),
      warningReports: Effect.fn('SourceReader.warningReports')(function* (id, after) {
        return yield* statements.warningReports({ id, after })
      }, InfrastructureError.wrap('SourceReader')),
      byEliIdentifier: Effect.fn('SourceReader.byEliIdentifier')(function* (identifier) {
        return yield* statements.byEliIdentifier(identifier)
      }, InfrastructureError.wrap('SourceReader')),
      officialFiles: Effect.fn('SourceReader.officialFiles')(function* (editionId) {
        const rows = yield* statements.officialFiles(editionId)

        return rows.map(({ pageCount, ...file }) => ({
          ...file,
          pageCount: Option.getOrThrow(pageCount),
        }))
      }, InfrastructureError.wrap('SourceReader')),
      hasOfficialFiles: Effect.fn('SourceReader.hasOfficialFiles')(function* (editionId) {
        return Option.isSome(yield* statements.firstOfficialFile(editionId))
      }, InfrastructureError.wrap('SourceReader')),
      hasBuildWarning: Effect.fn('SourceReader.hasBuildWarning')(function* (editionId, kind) {
        return Option.isSome(yield* statements.firstBuildWarning({ editionId, kind }))
      }, InfrastructureError.wrap('SourceReader')),
      matchingBaseEdition: Effect.fn('SourceReader.matchingBaseEdition')(function* (
        documentId,
        identifier,
        stateDate,
        provisions,
      ) {
        return yield* statements.matchingBaseEdition({
          documentId,
          identifier,
          stateDate,
          provisions,
        })
      }, InfrastructureError.wrap('SourceReader')),
      previousStructuredEdition: Effect.fn('SourceReader.previousStructuredEdition')(function* (
        documentId,
        effectiveFrom,
        exclude,
      ) {
        return yield* statements.previousStructuredEdition({ documentId, effectiveFrom, exclude })
      }, InfrastructureError.wrap('SourceReader')),
      hasSections: Effect.fn('SourceReader.hasSections')(function* (id) {
        return Option.isSome(yield* statements.firstSection(id))
      }, InfrastructureError.wrap('SourceReader')),
      editions: Effect.fn('SourceReader.editions')(function* (documentId, request) {
        return yield* statements.paginateEditions(documentId, request)
      }, InfrastructureError.wrap('SourceReader')),
      edition: Effect.fn('SourceReader.edition')(
        function* (id) {
          return yield* lookups.edition(id)
        },
        Effect.catchNoSuchElement,
        InfrastructureError.wrap('SourceReader'),
      ),
      pdf: Effect.fn('SourceReader.pdf')(function* (id) {
        const asset = yield* lookups.pdf(id).pipe(Effect.catchNoSuchElement)

        return Option.flatMap(asset, row =>
          Option.map(
            row.pageCount,
            pageCount => ({ ...row, mediaType: pdfMediaType, pageCount }) as const,
          ),
        )
      }, InfrastructureError.wrap('SourceReader')),

      list: Effect.fn('SourceReader.list')(function* (request) {
        return yield* statements.paginateDocuments(undefined, request)
      }, InfrastructureError.wrap('SourceReader')),
      find: Effect.fn('SourceReader.find')(
        function* (id) {
          return yield* lookups.find(id)
        },
        Effect.catchNoSuchElement,
        InfrastructureError.wrap('SourceReader'),
      ),
      byCode: Effect.fn('SourceReader.byCode')(function* (code) {
        return yield* statements.byCode(code)
      }, InfrastructureError.wrap('SourceReader')),
    })
  }),
)
