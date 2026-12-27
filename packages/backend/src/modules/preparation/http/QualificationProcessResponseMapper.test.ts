import { describe, expect, it } from '@effect/vitest'
import {
  ProcessGuideResponse,
  QualificationChecklist,
} from '@inzpro/api-contracts/modules/qualification-process/responses'
import { ProcessGuidePosition } from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Option, Schema } from 'effect'
import { ProcessStage } from '~backend/modules/qualifications/public.js'

import * as ChecklistPolicy from '../domain/ChecklistPolicy.js'
import * as LearnerFixtures from '../testing/LearnerFixtures.js'
import * as QualificationProcessResponseMapper from './QualificationProcessResponseMapper.js'

const at = DateTime.makeUnsafe('2027-05-21T08:00:00.000Z')
const { goal } = LearnerFixtures.learnerPath

const stage = Schema.decodeSync(ProcessStage)({
  id: LearnerFixtures.uuid(20),
  code: 'application',
  name: 'Application',
  phase: 'formalities',
  description: paragraphs('Text'),
  sourceUrl: 'https://example.com',
  checkedAt: '2026-01-01T00:00:00.000Z',
})

const dated = Option.some({
  scope: 'shared' as const,
  startsAt: at,
  endsAt: Option.some(at),
  isConfirmed: false,
  isChanged: false,
  timing: 'upcoming' as const,
  source: Option.some({ url: 'https://example.com/date', checkedAt: at }),
})

describe('QualificationProcessResponseMapper', () => {
  it.each([
    { stage: 'a dated stage', date: dated, shown: '2027-05-21T08:00:00.000Z' },
    { stage: 'an undated stage', date: Option.none(), shown: undefined },
  ])('shows the guide with $stage', ({ date, shown }) => {
    const response = QualificationProcessResponseMapper.toProcessGuideResponse(
      {
        examSession: {
          id: goal.examSessionId,
          name: goal.sessionName,
          writtenAt: at,
          isConfirmed: true,
        },
        districtChamber: Option.none(),
        today: at,
        currentPosition: ProcessGuidePosition.make(0),
        stages: [{ ...stage, date }],
      },
      new Map(),
    )

    expect(response.stages[0]?.date?.startsAt).toBe(shown)
    expect(response.districtChamber).toBeNull()
    expect(Schema.encodeSync(ProcessGuideResponse)(response)).toBeDefined()
  })

  it('shows ticked and unticked checklist items', () => {
    const response = QualificationProcessResponseMapper.toChecklistResponse(
      ChecklistPolicy.checklistForGoal(
        LearnerFixtures.checklistHeader(1),
        goal,
        [LearnerFixtures.checklistItem(1), LearnerFixtures.checklistItem(2)],
        [
          {
            checklistId: LearnerFixtures.checklistId(1),
            itemId: LearnerFixtures.itemId(1),
            tickedAt: at,
          },
        ],
      ),
    )

    expect(response.entries.map(entry => entry.tickedAt)).toEqual([
      '2027-05-21T08:00:00.000Z',
      null,
    ])
    expect(Schema.encodeSync(QualificationChecklist)(response)).toBeDefined()
  })
})
