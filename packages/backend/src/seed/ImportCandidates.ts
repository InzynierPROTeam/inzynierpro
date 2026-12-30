import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import { NodeRuntime } from '@effect/platform-node'
import { Effect, Layer, Console } from 'effect'
import { databaseLayerFromConfig } from '~backend/runtime/database/DatabaseLayer.js'
import { Transaction } from '~backend/runtime/database/Transaction.js'
import * as S3FileStorage from '~backend/runtime/storage/S3FileStorage.js'
import { StoredFiles } from '~backend/runtime/storage/StoredFiles.js'

import { importCandidates, InvalidCandidateArchive } from './CandidateArchive.js'

const connections = 2
const [file, ...rest] = process.argv.slice(2)

Effect.gen(function* () {
  if (!file || rest.length > 0) {
    return yield* new InvalidCandidateArchive({ location: 'expected one ZIP path' })
  }

  const bytes = yield* Effect.tryPromise(() =>
    readFile(resolve(process.env.INIT_CWD ?? process.cwd(), file)),
  )

  const totals = yield* importCandidates(bytes)
  yield* Effect.logInfo(JSON.stringify(totals))
}).pipe(
  Effect.provide(
    Layer.mergeAll(Transaction.layer, S3FileStorage.layer, StoredFiles.layer).pipe(
      Layer.provideMerge(databaseLayerFromConfig(connections)),
    ),
  ),
  Effect.catch(error =>
    Effect.gen(function* () {
      process.exitCode = 1

      yield* Console.error(
        error instanceof InvalidCandidateArchive ? error.location : 'Candidate import failed',
      )
    }),
  ),
  NodeRuntime.runMain({ disableErrorReporting: true }),
)
