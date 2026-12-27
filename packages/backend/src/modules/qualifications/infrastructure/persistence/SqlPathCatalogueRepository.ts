import { Array, Effect, Layer, Option } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { PathCatalogueRepository } from '../../application/ports/PathCatalogueRepository.js'
import { makePathCatalogueWriteStatements } from './PathCatalogueWriteStatements.js'

export const layer = Layer.effect(
  PathCatalogueRepository,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient
    const statements = makePathCatalogueWriteStatements(sql)

    return PathCatalogueRepository.of({
      editSpecialization: Effect.fn('Qualifications.SqlPathCatalogueRepository.editSpecialization')(
        (id, { name, description }) =>
          statements
            .editSpecialization({ id, name, description: Option.getOrNull(description) })
            .pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('PathCatalogueRepository'),
      ),
      editKind: Effect.fn('Qualifications.SqlPathCatalogueRepository.editKind')(
        (id, name) =>
          statements.editKind({ id, name }).pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('PathCatalogueRepository'),
      ),
      editScope: Effect.fn('Qualifications.SqlPathCatalogueRepository.editScope')(
        (id, name) =>
          statements.editScope({ id, name }).pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('PathCatalogueRepository'),
      ),
      hasParts: Effect.fn('Qualifications.SqlPathCatalogueRepository.hasParts')(
        path => statements.findParts(path).pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('PathCatalogueRepository'),
      ),
      createPath: Effect.fn('Qualifications.SqlPathCatalogueRepository.createPath')(
        path => statements.insertPath(path).pipe(Effect.map(Option.map(row => row.id))),
        InfrastructureError.wrap('PathCatalogueRepository'),
      ),
      setPublished: Effect.fn('Qualifications.SqlPathCatalogueRepository.setPublished')(
        (id, published) =>
          statements
            .updatePublication({ id, published })
            .pipe(Effect.map(Array.isReadonlyArrayNonEmpty)),
        InfrastructureError.wrap('PathCatalogueRepository'),
      ),
    })
  }),
)
