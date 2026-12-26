import { Array, Effect, Layer } from 'effect'
import { SqlClient } from 'effect/sql'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import { SyllabusImpactReader } from '../../application/ports/SyllabusImpactReader.js'
import { makeSyllabusImpactReadStatements } from './SyllabusImpactReadStatements.js'

export const layer = Layer.effect(
  SyllabusImpactReader,
  Effect.gen(function* () {
    const statements = makeSyllabusImpactReadStatements(yield* SqlClient.SqlClient)

    return SyllabusImpactReader.of({
      questions: Effect.fn('SourceEditorial.SqlSyllabusImpactReader.questions')(function* (
        pathId,
        documentIds,
      ) {
        if (!Array.isReadonlyArrayNonEmpty(documentIds)) {
          return []
        }

        return yield* statements.findQuestions({ pathId, documentIds })
      }, InfrastructureError.wrap('SyllabusImpactReader')),
      blueprintSections: Effect.fn('SourceEditorial.SqlSyllabusImpactReader.blueprintSections')(
        pathId => statements.findBlueprintSections(pathId),
        InfrastructureError.wrap('SyllabusImpactReader'),
      ),
    })
  }),
)
