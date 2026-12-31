import { resolve } from 'node:path'

import { NodeRuntime } from '@effect/platform-node'
import { Effect, Layer, Console } from 'effect'
import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import * as SqlStoredFiles from '~backend/runtime/storage/SqlStoredFiles.js'

import { importCandidates, InvalidCandidateImport } from './CandidateImport.js'

const connections = 2
const [file, ...rest] = process.argv.slice(2)

Effect.gen(function* () {
  if (!file || rest.length > 0) {
    return yield* new InvalidCandidateImport({ location: 'expected one JSON path' })
  }

  const totals = yield* importCandidates(resolve(process.env.INIT_CWD ?? process.cwd(), file))
  yield* Effect.logInfo(JSON.stringify(totals))
}).pipe(
  Effect.provide(
    Layer.mergeAll(Transaction.layer, S3FileStorage.layer, SqlStoredFiles.layer).pipe(
      Layer.provideMerge(databaseLayerFromConfig(connections)),
    ),
  ),
  Effect.catch(error =>
    Effect.gen(function* () {
      process.exitCode = 1

      yield* Console.error(
        error instanceof InvalidCandidateImport ? error.location : 'Candidate import failed',
      )
    }),
  ),
  NodeRuntime.runMain({ disableErrorReporting: true }),
)
