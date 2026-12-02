import {
  UserExamGoal,
  UserQualificationPath,
} from '@inzpro/api-contracts/modules/preparation/responses'
import { Schema } from 'effect'
import { describe, expect, it } from 'vitest'

import { recalledExamSessionChoices, recalledQuestionSetContextDefaults } from './utils'

const goal = {
  version: 2,
  examSessionId: '90000000-0000-4000-8000-000000000001',
  sessionName: 'Sesja Wiosenna',
  sessionIsConfirmed: true,
  writtenAt: '2027-05-21T07:00:00.000Z',
  oralPlanningAt: '2027-06-14T07:00:00.000Z',
  oralExamDate: '2027-06-17T22:00:00.000Z',
  accessScope: 'both',
} satisfies typeof UserExamGoal.Encoded

const pathWith = (
  overrides: Partial<typeof UserQualificationPath.Encoded> = {},
): UserQualificationPath =>
  Schema.decodeSync(UserQualificationPath)({
    id: '10000000-0000-4000-8000-000000000002',
    name: 'Konstrukcyjno-budowlana — kierowanie robotami bez ograniczeń',
    specialization: {
      id: '60000000-0000-4000-8000-000000000001',
      code: 'konstrukcyjno-budowlana',
      name: 'Konstrukcyjno-budowlana',
      description: null,
    },
    qualificationKind: {
      id: '70000000-0000-4000-8000-000000000001',
      code: 'kierowanie',
      name: 'Do kierowania robotami budowlanymi',
    },
    qualificationScope: {
      id: '80000000-0000-4000-8000-000000000001',
      code: 'bez-ograniczen',
      name: 'Bez ograniczeń',
    },
    accessScope: 'both',
    version: 1,
    archived: false,
    generalChamberId: '50000000-0000-4000-8000-000000000001',
    districtChamber: {
      id: '51000000-0000-4000-8000-000000000007',
      code: 'piib-mazowiecka',
      name: 'Mazowiecka Okręgowa Izba Inżynierów Budownictwa',
      shortName: 'MOIIB',
    },
    goal,
    ...overrides,
  })

describe('recalled question set defaults', () => {
  it('take the path, the goal session and the assignment chamber', () => {
    expect(recalledQuestionSetContextDefaults(pathWith())).toMatchObject({
      qualificationPathId: '10000000-0000-4000-8000-000000000002',
      examSessionId: '90000000-0000-4000-8000-000000000001',
      districtChamberId: '51000000-0000-4000-8000-000000000007',
    })
    expect(recalledQuestionSetContextDefaults(pathWith({ districtChamber: null }))).toMatchObject({
      districtChamberId: null,
    })
  })

  it('date the written part on the session written date', () => {
    expect(recalledQuestionSetContextDefaults(pathWith(), 'written')).toMatchObject({
      examPart: 'written',
      examDate: '2027-05-21T07:00:00.000Z',
    })
  })

  it('date the oral part on the personal oral date, or leave it empty without one', () => {
    expect(recalledQuestionSetContextDefaults(pathWith(), 'oral')).toMatchObject({
      examPart: 'oral',
      examDate: '2027-06-17T22:00:00.000Z',
    })
    expect(
      recalledQuestionSetContextDefaults(
        pathWith({ goal: { ...goal, oralExamDate: null } }),
        'oral',
      ),
    ).toMatchObject({ examPart: 'oral', examDate: null })
  })

  it('pick the part from an oral-only assignment and the written part otherwise', () => {
    expect(recalledQuestionSetContextDefaults(pathWith({ accessScope: 'oral' })).examPart).toBe(
      'oral',
    )
    expect(recalledQuestionSetContextDefaults(pathWith({ accessScope: 'both' })).examPart).toBe(
      'written',
    )
  })
})

describe('recalled exam session choices', () => {
  it('offer each goal session once, with its newest goal version', () => {
    const goals = [
      { ...goal, version: 3, examSessionId: '90000000-0000-4000-8000-000000000003' },
      goal,
      { ...goal, version: 1, oralExamDate: null },
    ].map(version => Schema.decodeSync(UserExamGoal)(version))

    expect(recalledExamSessionChoices(goals).map(choice => choice.version)).toEqual([3, 2])
  })
})
