import type { UserId } from '@inzpro/domain/modules/identity/user'
import {
  eliBuildQueued,
  eliBuildSucceeded,
} from '@inzpro/domain/modules/learning-content/eli-build'
import type { EliIdentifier } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Option } from 'effect'

import type { EliAmendments } from '../../domain/EliBuildModel.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { EliBuildScheduler } from '../ports/EliBuildScheduler.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as EliBuildProgressReading from './EliBuildProgressReading.js'

type Input = {
  readonly actorId: UserId
  readonly identifier: EliIdentifier
  readonly amendments: Option.Option<EliAmendments>
}

const reusableBuild = Effect.fnUntraced(function* ({
  identifier,
  amendments,
}: Pick<Input, 'identifier' | 'amendments'>) {
  const eliBuildReader = yield* EliBuildReader
  const sourceReader = yield* SourceReader
  const latest = yield* eliBuildReader.latest(identifier, amendments)

  if (Option.isNone(latest)) {
    return Option.none()
  }

  const progress = yield* EliBuildProgressReading.read(latest.value)

  if (progress.status === eliBuildQueued) {
    return Option.some(progress.id)
  }

  if (progress.status !== eliBuildSucceeded || Option.isSome(amendments)) {
    return Option.none()
  }

  const edition = yield* sourceReader.edition(progress.editionId)

  if (Option.isNone(edition)) {
    return Option.none()
  }

  const match = yield* sourceReader.matchingBaseEdition(
    edition.value.documentId,
    identifier,
    progress.report.stateDate,
    [],
  )

  return Option.exists(match, candidate => candidate.id === progress.editionId)
    ? Option.some(progress.id)
    : Option.none()
})

export const startBuild = Effect.fnUntraced(function* (input: Input) {
  const eliBuildRepository = yield* EliBuildRepository
  const eliBuildScheduler = yield* EliBuildScheduler
  const referenceDocumentRepository = yield* ReferenceDocumentRepository

  yield* referenceDocumentRepository.lockEliIdentifier(input.identifier)

  const existing = yield* reusableBuild(input)

  if (Option.isSome(existing)) {
    return { id: existing.value }
  }

  const { id } = yield* eliBuildRepository.create(input)

  yield* eliBuildScheduler.offer(id)

  return { id }
})
