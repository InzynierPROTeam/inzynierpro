import type { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect } from 'effect'

import type { EliBuildReport } from '../domain/eli-build.model.js'
import type { LearningContentWriteError } from './errors.js'

export class EliBuildRepository extends Context.Service<
  EliBuildRepository,
  {
    readonly create: (
      identifier: EliIdentifier,
    ) => Effect.Effect<{ readonly id: EliBuildId }, LearningContentWriteError>
    readonly complete: (
      id: EliBuildId,
      editionId: DocumentEditionId,
      report: EliBuildReport,
    ) => Effect.Effect<void, LearningContentWriteError>
  }
>()('api/modules/learning-content/EliBuildRepository') {}
