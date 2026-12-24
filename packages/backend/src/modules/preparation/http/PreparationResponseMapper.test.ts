import { describe, expect, it } from '@effect/vitest'
import {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import { DateTime, Option, Schema } from 'effect'

import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as PreparationResponseMapper from './PreparationResponseMapper.js'

const encodes = <A>(schema: Schema.Codec<A, unknown>, value: A) => Schema.encodeSync(schema)(value)

describe('PreparationResponseMapper', () => {
  it('shows a goal with the scope it had then and its own oral date', () => {
    const oralExamDate = Option.some(DateTime.makeUnsafe('2027-06-10T09:00:00.000Z'))

    const response = PreparationResponseMapper.toGoalResponse({
      ...LearnerFixtures.learnerPath.goal,
      oralExamDate,
    })

    expect(response).toMatchObject({
      accessScope: 'written',
      oralExamDate: '2027-06-10T09:00:00.000Z',
      writtenAt: '2027-05-21T08:00:00.000Z',
    })
    expect(response).not.toHaveProperty('accessScopeAtChange')
    expect(encodes(UserExamGoal, response)).toBeDefined()
  })

  it('shows a path without a district chamber and without an oral date as nulls', () => {
    const response = PreparationResponseMapper.toPathResponse(LearnerFixtures.learnerPath)

    expect(response).toMatchObject({ districtChamber: null, goal: { oralExamDate: null } })
    expect(encodes(UserQualificationPath, response)).toBeDefined()
  })
})
