import { Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SourceReader } from '../../application/ports/SourceReader.js'
import { makeSourceLookups, makeSourceReadStatements } from './SourceReadStatements.js'

export const layer = Layer.effect(
  SourceReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makeSourceReadStatements(sql)
    const lookups = makeSourceLookups(sql)

    return SourceReader.of({
      hasRelocation: Effect.fn('Sources.SqlSourceReader.hasRelocation')(function* (
        editionId,
        fromAddress,
      ) {
        return Option.isSome(yield* statements.firstRelocation({ editionId, fromAddress }))
      }, InfrastructureError.wrap('SourceReader')),
      relocations: Effect.fn('Sources.SqlSourceReader.relocations')(function* (id, request) {
        return yield* statements.paginateRelocations(id, request)
      }, InfrastructureError.wrap('SourceReader')),
      relocationsBetween: Effect.fn('Sources.SqlSourceReader.relocationsBetween')(function* (
        documentId,
        older,
        newer,
      ) {
        const range = {
          documentId,
          olderId: older.id,
          olderEffectiveFrom: older.effectiveFrom,
          newerId: newer.id,
          newerEffectiveFrom: newer.effectiveFrom,
        }

        const editions = yield* statements.chainEditionsBetween(range)
        const rows = Map.groupBy(yield* statements.relocationsBetween(range), row => row.editionId)

        return editions.map(({ id }) => ({
          id,
          relocations: (rows.get(id) ?? []).map(
            ({ editionId: _editionId, ...relocation }) => relocation,
          ),
        }))
      }, InfrastructureError.wrap('SourceReader')),
      editionRelocations: Effect.fn('Sources.SqlSourceReader.editionRelocations')(function* (id) {
        return yield* statements.editionRelocations(id)
      }, InfrastructureError.wrap('SourceReader')),
      relocationSources: Effect.fn('Sources.SqlSourceReader.relocationSources')(function* (id) {
        const rows = yield* statements.relocationSources(id)

        return rows.map(row => row.fromAddress)
      }, InfrastructureError.wrap('SourceReader')),
      comparisonRelocations: Effect.fn('Sources.SqlSourceReader.comparisonRelocations')(function* (
        id,
      ) {
        return yield* statements.comparisonRelocations(id)
      }, InfrastructureError.wrap('SourceReader')),
      byEliIdentifier: Effect.fn('Sources.SqlSourceReader.byEliIdentifier')(function* (identifier) {
        return yield* statements.byEliIdentifier(identifier)
      }, InfrastructureError.wrap('SourceReader')),
      officialFiles: Effect.fn('Sources.SqlSourceReader.officialFiles')(function* (editionId) {
        return yield* statements.officialFiles(editionId)
      }, InfrastructureError.wrap('SourceReader')),
      hasOfficialFiles: Effect.fn('Sources.SqlSourceReader.hasOfficialFiles')(function* (
        editionId,
      ) {
        return Option.isSome(yield* statements.firstOfficialFile(editionId))
      }, InfrastructureError.wrap('SourceReader')),
      matchingBaseEdition: Effect.fn('Sources.SqlSourceReader.matchingBaseEdition')(function* (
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
      previousStructuredEdition: Effect.fn('Sources.SqlSourceReader.previousStructuredEdition')(
        function* (documentId, effectiveFrom, exclude) {
          return yield* statements.previousStructuredEdition({
            documentId,
            effectiveFrom,
            exclude,
            publishedOnly: false,
          })
        },
        InfrastructureError.wrap('SourceReader'),
      ),
      previousPublishedStructuredEdition: Effect.fn(
        'Sources.SqlSourceReader.previousPublishedStructuredEdition',
      )(function* (documentId, effectiveFrom, exclude) {
        return yield* statements.previousStructuredEdition({
          documentId,
          effectiveFrom,
          exclude,
          publishedOnly: true,
        })
      }, InfrastructureError.wrap('SourceReader')),
      hasSections: Effect.fn('Sources.SqlSourceReader.hasSections')(function* (id) {
        return Option.isSome(yield* statements.firstSection(id))
      }, InfrastructureError.wrap('SourceReader')),
      editions: Effect.fn('Sources.SqlSourceReader.editions')(function* (documentId, request) {
        return yield* statements.paginateEditions(documentId, request)
      }, InfrastructureError.wrap('SourceReader')),
      edition: Effect.fn('Sources.SqlSourceReader.edition')(
        function* (id) {
          return yield* lookups.edition(id)
        },
        Effect.catchNoSuchElement,
        InfrastructureError.wrap('SourceReader'),
      ),
      list: Effect.fn('Sources.SqlSourceReader.list')(function* (request, search) {
        return yield* statements.paginateDocuments(search, request)
      }, InfrastructureError.wrap('SourceReader')),
      find: Effect.fn('Sources.SqlSourceReader.find')(
        function* (id) {
          return yield* lookups.find(id)
        },
        Effect.catchNoSuchElement,
        InfrastructureError.wrap('SourceReader'),
      ),
      byCode: Effect.fn('Sources.SqlSourceReader.byCode')(function* (code) {
        return yield* statements.byCode(code)
      }, InfrastructureError.wrap('SourceReader')),
    })
  }),
)
