import { DistrictChamberId } from '@inzpro/domain/modules/exam-calendar/district-chamber'
import { ExamSessionId } from '@inzpro/domain/modules/exam-calendar/exam-session'
import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { ChecklistItemId } from '@inzpro/domain/modules/qualification-process/checklist'
import {
  ProcessStageCode,
  ProcessStageDateId,
  ProcessStageId,
} from '@inzpro/domain/modules/qualification-process/process-stage'
import { paragraphs } from '@inzpro/rich-content/rich-content'
import { DateTime, Effect, Layer, Option } from 'effect'

import {
  type CurrentStageDate,
  ProcessEditingRepository,
} from '../application/ports/ProcessEditingRepository.js'
import type {
  ChecklistItemEntry,
  ProcessStageEntry,
  StageDateEntry,
  StageDateScopeKey,
} from '../domain/ManagedProcess.js'
import * as fix from './CatalogueStubs.js'

export const chamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')
export const stageId = ProcessStageId.make('60000000-0000-7000-8000-000000000001')
export const dateId = ProcessStageDateId.make('61000000-0000-7000-8000-000000000001')
export const districtChamberId = DistrictChamberId.make('51000000-0000-7000-8000-000000000001')
export const itemId = ChecklistItemId.make('62000000-0000-7000-8000-000000000001')
export const stageCode = ProcessStageCode.make('stub-stage')

export const stageEntry: ProcessStageEntry = {
  name: 'Wniosek',
  phase: 'formalities',
  description: paragraphs('Opis etapu'),
  sortOrder: 1,
  published: true,
  sourceUrl: 'https://example.org',
}

export const scope: StageDateScopeKey = {
  stageId,
  examSessionId: ExamSessionId.make('90000000-0000-7000-8000-000000000001'),
  districtChamberId: Option.none(),
}

export const dateEntry: StageDateEntry = {
  startsAt: DateTime.makeUnsafe('2027-05-01T00:00:00.000Z'),
  endsAt: Option.none(),
  isConfirmed: false,
  sourceUrl: 'https://example.org',
}

export const itemEntry: ChecklistItemEntry = {
  text: 'Opłata',
  stageId: Option.some(stageId),
  sortOrder: 1,
  carriesOver: false,
  published: true,
  sourceUrl: 'https://example.org',
}

export const processWorld = ({
  found = true,
  codeTaken = false,
  orderTaken = false,
  current = Option.none<CurrentStageDate>(),
  shared = Option.none<CurrentStageDate>(),
} = {}) => {
  const journal = fix.makeStaffJournal()
  const owner = found ? Option.some(chamberId) : Option.none()

  const layer = Layer.merge(
    journal.staff,
    Layer.mock(ProcessEditingRepository, {
      lockChamber: () => Effect.succeed(found),
      lockStageChamber: () => Effect.succeed(owner),
      lockItemChamber: () => Effect.succeed(owner),
      hasStageCode: () => Effect.succeed(codeTaken),
      isStageOrderTaken: () => Effect.succeed(orderTaken),
      isItemOrderTaken: () => Effect.succeed(orderTaken),
      hasStage: () => Effect.succeed(found),
      fitsScope: () => Effect.succeed(found),
      createStage: () => Effect.succeed(stageId),
      saveStage: () => journal.note('save stage'),
      lockDate: ({ districtChamberId }) =>
        Effect.succeed(
          Option.isNone(districtChamberId) ? Option.orElse(shared, () => current) : current,
        ),
      createDate: (_, __, changedAt) =>
        journal
          .note(
            `create date changed ${Option.getOrNull(Option.map(changedAt, at => at.epochMilliseconds))}`,
          )
          .pipe(Effect.as(dateId)),
      saveDate: (_, __, changedAt) =>
        journal.note(
          `save date changed ${Option.getOrNull(Option.map(changedAt, at => at.epochMilliseconds))}`,
        ),
      removeDate: () => Effect.succeed(found),
      createItem: () => Effect.succeed(itemId),
      saveItem: () => journal.note('save item'),
      checkRecord: () => Effect.succeed(found),
    }),
  )

  return { journal, layer }
}
