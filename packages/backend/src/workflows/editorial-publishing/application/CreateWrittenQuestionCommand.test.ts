import { describe, expect, it } from '@effect/vitest'
import { Effect, Option } from 'effect'

import { actorId, writtenQuestion, publishingStubs, recall } from '../testing/PublishingStubs.js'
import * as CreateWrittenQuestionCommand from './CreateWrittenQuestionCommand.js'

const create = (from: typeof recall | undefined) =>
  CreateWrittenQuestionCommand.execute({
    actorId,
    question: writtenQuestion,
    recall: Option.fromUndefinedOr(from),
  })

describe('CreateWrittenQuestionCommand', () => {
  it.effect('creates a manual question without touching any work item', () => {
    const { entries, layer } = publishingStubs({ handlesWork: false })

    return Effect.gen(function* () {
      yield* create(undefined)

      expect(entries).toEqual([
        'begin',
        'require content:edit',
        'create manual',
        'record create_written_question',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('links a recalled question to its item in the same transaction', () => {
    const { entries, layer } = publishingStubs()

    return Effect.gen(function* () {
      yield* create(recall)

      expect(entries).toEqual([
        'begin',
        'require content:edit',
        'require work_items:handle',
        'create recalled',
        'lock item',
        'LinkDevelopedQuestion',
        'record create_written_question',
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('creates nothing from a recall for someone who may not handle work', () => {
    const { entries, layer } = publishingStubs({ handlesWork: false })

    return Effect.gen(function* () {
      yield* Effect.flip(create(recall))

      expect(entries.at(-1)).toBe('rollback')
      expect(entries).not.toContain('create recalled')
    }).pipe(Effect.provide(layer))
  })
})
