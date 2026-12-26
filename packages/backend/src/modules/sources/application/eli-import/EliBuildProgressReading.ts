import {
  eliBuildFailed,
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import { Effect, Option } from 'effect'

import type { EliBuild, EliBuildProgress } from '../../domain/EliBuildModel.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { SourceReader } from '../ports/SourceReader.js'

const completed = ({
  id,
  identifier,
  editionId,
  report,
}: EliBuild): Option.Option<EliBuildProgress> =>
  Option.all({ editionId, report }).pipe(
    Option.map(result => ({ id, identifier, status: eliBuildSucceeded, ...result })),
  )

const withoutDiscardedComparison = Effect.fnUntraced(function* (progress: EliBuildProgress) {
  if (progress.status !== eliBuildSucceeded || Option.isNone(progress.report.comparison)) {
    return progress
  }

  const sourceReader = yield* SourceReader
  const previous = yield* sourceReader.edition(progress.report.comparison.value.previousEditionId)

  return Option.isSome(previous)
    ? progress
    : { ...progress, report: { ...progress.report, comparison: Option.none() } }
})

export const read = Effect.fnUntraced(function* (build: EliBuild) {
  const result = completed(build)

  if (Option.isSome(result)) {
    return yield* withoutDiscardedComparison(result.value)
  }

  const eliBuildBacklogReader = yield* EliBuildBacklogReader
  const eliBuildReader = yield* EliBuildReader
  const { id, identifier } = build

  if (yield* eliBuildBacklogReader.isQueued(id)) {
    const queued: EliBuildProgress = { id, identifier, status: eliBuildQueued }

    return queued
  }

  const latest = yield* eliBuildReader.find(id)
  const failed: EliBuildProgress = { id, identifier, status: eliBuildFailed }

  const finished = Option.flatMap(latest, completed)

  if (Option.isSome(finished)) {
    return yield* withoutDiscardedComparison(finished.value)
  }

  return failed
})
