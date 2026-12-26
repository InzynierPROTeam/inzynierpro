import { describe, expect, it } from '@effect/vitest'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { Effect, Layer, Option } from 'effect'
import { EditorialQuestions } from '~backend/modules/learning-content/public.js'
import { makeJournal } from '~backend/testing/Journal.js'

import { WorkChangeRefused } from '../../domain/WorkItemErrors.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as Ports from '../../testing/WorkItemPorts.js'
import { idOf, question } from '../../testing/WorkItemSamples.js'
import * as CreateTaskCommand from './CreateTaskCommand.js'

const preview = {
  revisionId: idOf(60),
  questionId: question.targetId,
  type: question.type,
  questionText: 'Pytanie',
  current: true,
  oralBody: Option.none(),
  solution: paragraphs('Bo tak.'),
  answers: [],
}

const task = {
  actorId: Ports.editor,
  title: 'Przejrzyj pytanie',
  description: 'Po zmianie normy.',
  priority: 'high' as const,
  targets: [question],
}

const scenario = (previews: ReadonlyArray<typeof preview> = [preview]) => {
  const journal = makeJournal()
  const stored = Ports.makeStoredItems(journal)

  return {
    journal,
    stored,
    layer: Layer.mergeAll(
      journal.transaction,
      Ports.staffChanges(journal),
      stored.repository,
      Layer.mock(EditorialQuestions)({ previews: () => Effect.succeed(previews) }),
    ),
  }
}

describe('CreateTaskCommand', () => {
  it.effect('creates an open task with its questions and records it', () => {
    const { journal, stored, layer } = scenario()

    return Effect.gen(function* () {
      expect(yield* CreateTaskCommand.execute(task)).toEqual({ id: Ports.createdId })
      expect(yield* stored.created).toEqual([
        {
          kind: 'task',
          title: Option.some(task.title),
          description: task.description,
          priority: 'high',
          status: 'open',
          previousId: Option.none(),
          questionId: Option.none(),
        },
      ])
      expect(yield* stored.saved).toEqual([
        WorkItemEvent.TargetAdded({ itemId: Ports.createdId, target: question }),
      ])
      expect(journal.entries).toEqual([
        'begin',
        'check work_items:handle',
        `history status by ${Ports.editor}`,
        `activity create_task ${Ports.createdId}`,
        'commit',
      ])
    }).pipe(Effect.provide(layer))
  })

  it.effect('refuses a question that is not current, of another type or named twice', () => {
    const outdated = scenario([{ ...preview, current: false }])
    const current = scenario()

    const refusal = new WorkChangeRefused({ reason: 'target_not_accepted' })

    return Effect.gen(function* () {
      expect(
        yield* CreateTaskCommand.execute(task).pipe(Effect.provide(outdated.layer), Effect.flip),
      ).toEqual(refusal)

      for (const targets of [
        [{ ...question, type: 'oral_question' as const }],
        [question, question],
      ]) {
        expect(
          yield* CreateTaskCommand.execute({ ...task, targets }).pipe(
            Effect.provide(current.layer),
            Effect.flip,
          ),
        ).toEqual(refusal)
      }

      expect(yield* outdated.stored.created).toEqual([])
      expect(yield* current.stored.created).toEqual([])
    })
  })
})
