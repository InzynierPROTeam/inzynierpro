import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Schema } from 'effect'
import { SecureRandom } from 'effect/crypto'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import { runFixture } from '~backend/testing/RunFixture.js'
import { collectPathUpdate } from '~backend/workflows/material-updates/application/PathMaterialUpdate.js'
import { MaterialUpdateRunId } from '~backend/workflows/material-updates/domain/MaterialUpdate.js'

const pathId = Schema.decodeUnknownSync(QualificationPathId)(process.argv[2])

await runFixture(
  Transaction.pipe(
    Effect.flatMap(transaction =>
      transaction.run(
        collectPathUpdate(pathId, MaterialUpdateRunId.make(SecureRandom.uuidV7Unsafe())),
      ),
    ),
  ),
)
