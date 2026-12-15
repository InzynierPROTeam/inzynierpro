import {
  eliBuildFailed,
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { Context, Effect, Layer, Option } from 'effect'
import { BackgroundJobsReader } from '~api/modules/background-jobs/application/background-jobs.reader.js'
import type { BackgroundJobsReadError } from '~api/modules/background-jobs/application/errors.js'

import {
  eliBuildQueueName,
  type EliBuild,
  type EliBuildProgress,
} from '../domain/eli-build.model.js'
import { EliBuildReader } from './eli-build.reader.js'
import type { LearningContentReadError } from './errors.js'

const completed = ({
  id,
  identifier,
  editionId,
  report,
}: EliBuild): Option.Option<EliBuildProgress> =>
  Option.all({ editionId, report }).pipe(
    Option.map(result => ({ id, identifier, status: eliBuildSucceeded, ...result })),
  )

export class EliBuildProgressService extends Context.Service<
  EliBuildProgressService,
  {
    readonly read: (
      build: EliBuild,
    ) => Effect.Effect<EliBuildProgress, LearningContentReadError | BackgroundJobsReadError>
  }
>()('api/modules/learning-content/EliBuildProgressService') {
  static readonly layer = Layer.effect(
    EliBuildProgressService,
    Effect.gen(function* () {
      const backgroundJobsReader = yield* BackgroundJobsReader
      const eliBuildReader = yield* EliBuildReader

      return EliBuildProgressService.of({
        read: Effect.fn('EliBuildProgressService.read')(function* (build) {
          const result = completed(build)

          if (Option.isSome(result)) {
            return result.value
          }

          const { id, identifier } = build

          if (yield* backgroundJobsReader.isPending({ queue: eliBuildQueueName, id })) {
            return { id, identifier, status: eliBuildQueued } as const
          }

          const latest = yield* eliBuildReader.find(id)

          return Option.flatMap(latest, completed).pipe(
            Option.getOrElse(() => ({ id, identifier, status: eliBuildFailed }) as const),
          )
        }),
      })
    }),
  )
}
