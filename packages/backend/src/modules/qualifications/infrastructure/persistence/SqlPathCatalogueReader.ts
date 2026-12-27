import { Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathCatalogueReader } from '../../application/ports/PathCatalogueReader.js'
import { makePathCatalogueReadStatements } from './PathCatalogueReadStatements.js'

export const layer = Layer.effect(
  PathCatalogueReader,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathCatalogueReadStatements(sql)

    const findCatalogue = Effect.all({
      specializations: statements.findSpecializations(),
      kinds: statements.findKinds(),
      scopes: statements.findScopes(),
      paths: statements.findPaths(),
    })

    return PathCatalogueReader.of({
      catalogue: findCatalogue.pipe(
        InfrastructureError.wrap('PathCatalogueReader'),
        Effect.withSpan('Qualifications.SqlPathCatalogueReader.catalogue'),
      ),
    })
  }),
)
