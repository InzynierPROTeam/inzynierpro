import { Effect, Queue } from 'effect'
import { InfrastructureError } from '~backend/runtime/InfrastructureError.js'
import { JobBacklogReader } from '~backend/runtime/jobs/JobBacklogReader.js'
import type { makeJobQueue } from '~backend/runtime/jobs/JobQueue.js'

const refused = new InfrastructureError({ service: 'JobRetries', cause: 'refused' })

export const isKeptAfterFailure = Effect.fnUntraced(function* <A>(
  queue: Effect.Success<ReturnType<typeof makeJobQueue<A>>>,
  payload: A,
) {
  const jobBacklogReader = yield* JobBacklogReader
  const taken = yield* Queue.unbounded<string>()

  yield* Effect.forkScoped(
    queue.process((_payload, job) =>
      Queue.offer(taken, job.id).pipe(Effect.andThen(Effect.fail(refused))),
    ),
  )

  const attempt = Effect.fnUntraced(function* (id: string) {
    yield* queue.offer(payload, { id })
    yield* Queue.take(taken).pipe(Effect.repeat({ until: takenId => takenId === id }))
  })

  yield* attempt('failing')
  yield* attempt('next')

  return yield* jobBacklogReader.isPending({ queue: queue.name, id: 'failing' })
})
