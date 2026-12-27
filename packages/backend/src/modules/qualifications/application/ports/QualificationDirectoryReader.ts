import { Context, type Effect } from 'effect'
import type { InfrastructureError } from '~backend/runtime/InfrastructureError.js'

import type {
  DirectoryChamber,
  DirectoryPath,
  DirectorySession,
} from '../../domain/QualificationDirectoryModel.js'

export class QualificationDirectoryReader extends Context.Service<
  QualificationDirectoryReader,
  {
    readonly chambers: Effect.Effect<ReadonlyArray<DirectoryChamber>, InfrastructureError>
    readonly sessions: Effect.Effect<ReadonlyArray<DirectorySession>, InfrastructureError>
    readonly paths: Effect.Effect<ReadonlyArray<DirectoryPath>, InfrastructureError>
  }
>()('backend/qualifications/QualificationDirectoryReader') {}
