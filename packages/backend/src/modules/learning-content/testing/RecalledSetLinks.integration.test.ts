import { expect } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { Effect, Layer, Option } from 'effect'
import { contentRuleStatements } from '~backend/testing/ContentRuleStatements.js'
import { examConfiguration, pathOf } from '~backend/testing/ExamContent.js'
import { integration } from '~backend/testing/SharedApi.js'

import { OralQuestionStructureRepository } from '../application/ports/OralQuestionStructureRepository.js'
import * as SqlOralQuestionStructureRepository from '../infrastructure/persistence/oral/SqlOralQuestionStructureRepository.js'
import * as Editors from './Editors.js'
import * as QuestionDrivers from './QuestionDrivers.js'

const chamber = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
const otherChamber = DistrictChamberId.make('51000000-0000-7000-8000-000000000002')

const subjects = SqlOralQuestionStructureRepository.layer.pipe(
  Layer.provideMerge(Editors.editingRuntime),
)

const linkedQuestion = Effect.gen(function* () {
  const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
  const statements = yield* contentRuleStatements
  const { client } = yield* Editors.editor
  const pathId = yield* pathOf(examConfiguration)
  const categoryId = yield* Editors.oralCategoryOn(pathId)
  const { questionId } = yield* QuestionDrivers.oralDraft(client, categoryId)

  const set = (districtChamberId = chamber) =>
    statements
      .addRecalledSet({
        pathId,
        examSessionId: examConfiguration.examSessionId,
        districtChamberId,
      })
      .pipe(Effect.map(added => added.id))

  const linkTo = (recalledSetId: Option.Option<Effect.Success<ReturnType<typeof set>>>) =>
    oralQuestionStructureRepository.addRegionalLink({
      questionId,
      districtChamberId: chamber,
      recalledSetId,
      sourceKind: Option.some('recollection'),
    })

  const linkedSets = client.OralCatalogue.ListOralRegionalLinks({
    params: { questionId },
    query: {},
  }).pipe(Effect.map(listed => listed.data.map(link => link.recalledSetId)))

  return { statements, questionId, set, linkTo, linkedSets }
})

integration('the regional links of recalled sets', shared => {
  shared.layer(subjects)(it => {
    it.effect('outlive a deleted set with the set emptied', () =>
      Effect.gen(function* () {
        const { statements, set, linkTo, linkedSets } = yield* linkedQuestion
        const only = yield* set()

        yield* linkTo(Option.some(only))
        yield* statements.deleteRecalledSets([only])

        expect(yield* linkedSets).toEqual([null])
      }),
    )

    it.effect('are merged when a deleted set would repeat a link', () =>
      Effect.gen(function* () {
        const { statements, set, linkTo, linkedSets } = yield* linkedQuestion
        const first = yield* set()
        const second = yield* set()

        yield* linkTo(Option.none())
        yield* linkTo(Option.some(first))
        yield* statements.deleteRecalledSets([first])

        expect(yield* linkedSets).toEqual([null])

        yield* linkTo(Option.some(second))
        yield* statements.deleteRecalledSets([second])

        expect(yield* linkedSets).toEqual([null])
      }),
    )

    it.effect('are merged when several sets are deleted at once', () =>
      Effect.gen(function* () {
        const { statements, set, linkTo, linkedSets } = yield* linkedQuestion
        const sets = [yield* set(), yield* set()]

        for (const id of sets) {
          yield* linkTo(Option.some(id))
        }

        yield* statements.deleteRecalledSets(sets)

        expect(yield* linkedSets).toEqual([null])
      }),
    )

    it.effect('take only a set of the linked chamber as their source', () =>
      Effect.gen(function* () {
        const oralQuestionStructureRepository = yield* OralQuestionStructureRepository
        const { questionId, set } = yield* linkedQuestion

        const sourceValidity = Effect.fnUntraced(function* (districtChamberId: typeof chamber) {
          const context = yield* oralQuestionStructureRepository.regionalLinkContext({
            questionId,
            districtChamberId: chamber,
            recalledSetId: Option.some(yield* set(districtChamberId)),
            sourceKind: Option.some('recollection'),
          })

          return Option.getOrThrow(context).validSource
        })

        expect(yield* sourceValidity(chamber)).toBe(true)
        expect(yield* sourceValidity(otherChamber)).toBe(false)
      }),
    )
  })
})
