import { describe, expect, it } from '@effect/vitest'
import { EliBuildId } from '@inzpro/domain/modules/learning-content/eli-build'
import { EliInput } from '@inzpro/domain/modules/learning-content/eli-identifier'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { EliAmendments, EliBuild } from '../../domain/EliBuildModel.js'
import { actId, eliBuild, report } from '../../testing/EliSamples.js'
import { buildId, editionId, otherEditionId, sourceEdition } from '../../testing/SourceSamples.js'
import * as SourceUploadStubs from '../../testing/SourceUploadStubs.js'
import { EliBuildBacklogReader } from '../ports/EliBuildBacklogReader.js'
import { EliBuildReader } from '../ports/EliBuildReader.js'
import { EliBuildRepository } from '../ports/EliBuildRepository.js'
import { EliBuildScheduler } from '../ports/EliBuildScheduler.js'
import { ReferenceDocumentRepository } from '../ports/ReferenceDocumentRepository.js'
import { SourceReader } from '../ports/SourceReader.js'
import * as StartEliBuildCommand from './StartEliBuildCommand.js'

const { manager } = SourceUploadStubs

const newId = EliBuildId.make('0198a000-0000-7000-8000-000000000031')

const completed = eliBuild({
  editionId: Option.some(editionId),
  report: Option.some(report()),
})

const starting = (input: {
  readonly latest: Option.Option<EliBuild>
  readonly queued?: boolean
  readonly matching?: typeof editionId
  readonly amendments?: EliAmendments
}) => {
  const journal = makeJournal()

  const services = Layer.mergeAll(
    journal.transaction,
    SourceUploadStubs.staffServices(journal),
    Layer.mock(EliBuildReader, {
      latest: () => Effect.succeed(input.latest),
      find: () => Effect.succeed(input.latest),
    }),
    Layer.mock(EliBuildBacklogReader, {
      isQueued: () => Effect.succeed(input.queued ?? false),
    }),
    Layer.mock(EliBuildRepository, {
      create: created =>
        journal.note(`create ${created.identifier}`).pipe(Effect.as({ id: newId })),
    }),
    Layer.mock(EliBuildScheduler, { offer: id => journal.note(`offer ${id}`) }),
    Layer.mock(ReferenceDocumentRepository, {
      lockEliIdentifier: identifier => journal.note(`lock act ${identifier}`),
    }),
    Layer.mock(SourceReader, {
      edition: () => Effect.succeedSome(sourceEdition()),
      matchingBaseEdition: () => Effect.succeedSome({ id: input.matching ?? editionId }),
    }),
  )

  const start = StartEliBuildCommand.execute({
    actorId: manager,
    identifier: EliInput.make(actId),
    amendments: Option.fromUndefinedOr(input.amendments),
  }).pipe(Effect.provide(services))

  return { journal, start }
}

describe('StartEliBuildCommand', () => {
  it.effect.each([
    { situation: 'the act was never built', input: { latest: Option.none<EliBuild>() } },
    { situation: 'the last build failed', input: { latest: Option.some(eliBuild()) } },
    {
      situation: 'the built edition is no longer the matching one',
      input: { latest: Option.some(completed), matching: otherEditionId },
    },
    {
      situation: 'amendments are asked of a finished build',
      input: {
        latest: Option.some(completed),
        amendments: { mode: 'by_date' as const, stateDate: '2025-01-01' },
      },
    },
  ])('creates and schedules a build when $situation', ({ input }) => {
    const { journal, start } = starting(input)

    return Effect.gen(function* () {
      expect(yield* start).toEqual({ id: newId })
      expect(journal.entries).toEqual([
        'begin',
        `lock sources:manage of ${manager}`,
        `lock act ${actId}`,
        `create ${actId}`,
        `offer ${newId}`,
        `activity start_eli_build ${newId}`,
        'commit',
      ])
    })
  })

  it.effect.each([
    {
      situation: 'a build still waiting',
      input: { latest: Option.some(eliBuild()), queued: true },
    },
    { situation: 'a build whose edition still matches', input: { latest: Option.some(completed) } },
  ])('returns $situation', ({ input }) => {
    const { journal, start } = starting(input)

    return Effect.gen(function* () {
      expect(yield* start).toEqual({ id: buildId })
      expect(journal.entries).not.toContain(`offer ${newId}`)
    })
  })
})
