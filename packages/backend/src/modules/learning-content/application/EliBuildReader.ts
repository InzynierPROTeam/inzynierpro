import type { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Context, type Effect, type Option } from 'effect'

import type { EliAmendments } from '../domain/EliBuildModel.js'
import type { EliBuild } from '../domain/EliBuildModel.js'
import type { LearningContentReadError } from './Errors.js'

export class EliBuildReader extends Context.Service<
  EliBuildReader,
  {
    readonly find: (
      id: EliBuildId,
    ) => Effect.Effect<Option.Option<EliBuild>, LearningContentReadError>
    readonly latest: (
      identifier: EliIdentifier,
      amendments: Option.Option<EliAmendments>,
    ) => Effect.Effect<Option.Option<EliBuild>, LearningContentReadError>
  }
>()('api/modules/learning-content/EliBuildReader') {}
