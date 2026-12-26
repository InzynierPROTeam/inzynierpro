import { describe, expect, it } from '@effect/vitest'
import { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Effect, Layer, Option } from 'effect'
import { makeJournal } from '~backend/testing/Journal.js'

import type { WorkItem } from '../../domain/WorkItem.js'
import { WorkItemEvent } from '../../domain/WorkItemEvent.js'
import * as Ports from '../../testing/WorkItemPorts.js'
import { idOf, itemIdOf, itemOf, question } from '../../testing/WorkItemSamples.js'
import { type LatestIssue, WorkItemRepository } from '../ports/WorkItemRepository.js'
import { WorkIntake } from './WorkIntake.js'

const pathId = QualificationPathId.make(idOf(70))

const report = {
  authorId: Ports.outsider,
  reportId: idOf(10),
  reportKind: 'wrong_answer',
  questionType: question.type,
  questionId: question.targetId,
  pathId,
} as const

const scenario = ({
  opened = itemOf({ id: Ports.createdId }),
  latest = Option.none<LatestIssue>(),
}: { readonly opened?: WorkItem; readonly latest?: Option.Option<LatestIssue> } = {}) => {
  const journal = makeJournal()
  const earlier = itemOf({ id: itemIdOf(5) })
  const stored = Ports.makeStoredItems(journal, [opened, earlier])

  const repository = Layer.mock(WorkItemRepository)({
    ...stored.methods,
    lockTarget: () => journal.note('lock question'),
    addCheckedSources: (_id, sources) =>
      journal.note(`check ${sources.map(source => source.id).join(' ')}`),
    lockLatestIssue: () => Effect.succeed(latest),
  })

  return {
    journal,
    stored,
    layer: WorkIntake.layer.pipe(
      Layer.provide(Ports.workItemsOver(repository)),
      Layer.provide(repository),
    ),
  }
}

const source = {
  type: 'question_report',
  id: report.reportId,
  question: Option.some(question),
} as const

describe('WorkIntake', () => {
  it.effect('says whether the latest issue of a question is being handled', () =>
    Effect.gen(function* () {
      const isInReview = (status: LatestIssue['status']) =>
        WorkIntake.use(workIntake => workIntake.lockQuestionIssue(question.targetId)).pipe(
          Effect.provide(scenario({ latest: Option.some({ id: itemIdOf(5), status }) }).layer),
        )

      expect(yield* isInReview('in_progress')).toEqual({ isInReview: true })
      expect(yield* isInReview('open')).toEqual({ isInReview: false })
    }),
  )

  it.effect('attaches a report to the issue still being worked on', () => {
    const { stored, layer } = scenario({ latest: Option.some({ id: itemIdOf(5), status: 'open' }) })

    return Effect.gen(function* () {
      const workIntake = yield* WorkIntake

      yield* workIntake.attachQuestionReport(report)

      expect(yield* stored.created).toEqual([])
      expect((yield* stored.saved)[0]).toEqual(
        WorkItemEvent.SourceAttached({ itemId: itemIdOf(5), source, pathId: Option.some(pathId) }),
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('opens a new issue that follows a closed one', () => {
    const { stored, layer } = scenario({ latest: Option.some({ id: itemIdOf(5), status: 'done' }) })

    return Effect.gen(function* () {
      const workIntake = yield* WorkIntake

      yield* workIntake.attachQuestionReport(report)

      expect(yield* stored.created).toMatchObject([
        {
          kind: 'question_issue',
          priority: 'high',
          status: 'open',
          previousId: Option.some(itemIdOf(5)),
          questionId: Option.some(question.targetId),
        },
      ])
      expect((yield* stored.saved)[0]).toEqual(
        WorkItemEvent.SourceAttached({
          itemId: Ports.createdId,
          source,
          pathId: Option.some(pathId),
        }),
      )
    }).pipe(Effect.provide(layer))
  })

  it.effect('opens its own item for a recalled set and for an app report', () => {
    const recalls = scenario({
      opened: itemOf({ id: Ports.createdId, kind: 'recalled_questions' }),
    })

    const problem = scenario({ opened: itemOf({ id: Ports.createdId, kind: 'app_issue' }) })

    return Effect.gen(function* () {
      yield* WorkIntake.use(workIntake =>
        workIntake.openRecalledQuestions(Ports.outsider, idOf(12), pathId),
      ).pipe(Effect.provide(recalls.layer))

      yield* WorkIntake.use(workIntake =>
        workIntake.openAppIssue(Ports.outsider, idOf(11), 'idea'),
      ).pipe(Effect.provide(problem.layer))

      expect(yield* recalls.stored.created).toMatchObject([{ kind: 'recalled_questions' }])
      expect(yield* recalls.stored.saved).toMatchObject([
        { source: { type: 'recalled_question_set', id: idOf(12) }, pathId: Option.some(pathId) },
      ])
      expect(yield* problem.stored.created).toMatchObject([{ kind: 'app_issue', priority: 'low' }])
      expect(yield* problem.stored.saved).toMatchObject([
        { source: { type: 'app_report', id: idOf(11) }, pathId: Option.none() },
      ])
    })
  })

  it.effect('opens one check task for the named submissions, and none without them', () => {
    const { journal, stored, layer } = scenario()
    const checked = { type: 'question_report', id: report.reportId, pathId: Option.some(pathId) }

    return Effect.gen(function* () {
      const workIntake = yield* WorkIntake

      yield* workIntake.openPersonalDataCheck([])

      expect(yield* stored.created).toEqual([])
      expect(journal.entries).toEqual([])

      yield* workIntake.openPersonalDataCheck([{ ...checked, type: 'question_report' }])

      expect(yield* stored.created).toMatchObject([{ kind: 'personal_data_check' }])
      expect(journal.entries).toEqual([`check ${report.reportId}`])
    }).pipe(Effect.provide(layer))
  })
})
