import { describe, expect, it } from '@effect/vitest'
import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import {
  reportedInMyChamberOralQuestionScope,
  pathOralQuestionScope,
} from '@inzpro/domain/modules/oral-study/oral-study-session'
import { Effect, Option } from 'effect'

import * as StudyFixtures from '../testing/StudyFixtures.js'
import * as OralQuestionScopePolicy from './OralQuestionScopePolicy.js'
import { DistrictChamberNotChosen } from './OralStudySessionErrors.js'

const id = DistrictChamberId.make(StudyFixtures.uuid(5))

describe('OralQuestionScopePolicy', () => {
  it.effect('does not narrow the whole path', () =>
    Effect.gen(function* () {
      const filter = yield* OralQuestionScopePolicy.oralQuestionFilter(
        pathOralQuestionScope,
        Option.some({ id }),
      )

      expect(filter).toEqual(OralQuestionScopePolicy.wholePathFilter)
    }),
  )

  it.effect('narrows to the chosen chamber', () =>
    Effect.gen(function* () {
      const filter = yield* OralQuestionScopePolicy.oralQuestionFilter(
        reportedInMyChamberOralQuestionScope,
        Option.some({ id }),
      )

      expect(filter).toEqual({
        questionScope: reportedInMyChamberOralQuestionScope,
        reportedIn: Option.some(id),
      })
    }),
  )

  it.effect('refuses the chamber filter without a chosen chamber', () =>
    Effect.gen(function* () {
      const failure = yield* Effect.flip(
        OralQuestionScopePolicy.oralQuestionFilter(
          reportedInMyChamberOralQuestionScope,
          Option.none(),
        ),
      )

      expect(failure).toEqual(new DistrictChamberNotChosen())
    }),
  )
})
