import { Layer } from 'effect'

import { ChecklistItemService } from './application/checklist-item.service.js'
import { CurrentChecklistService } from './application/current-checklist.service.js'
import { ChecklistDataService } from './application/learner-data.service.js'
import * as ProcessScheduleReaderPostgres from './infrastructure/process-schedule.reader.postgres.js'
import * as ProcessScheduleRepositoryPostgres from './infrastructure/process-schedule.repository.postgres.js'
import * as QualificationChecklistReaderPostgres from './infrastructure/qualification-checklist.reader.postgres.js'
import * as QualificationChecklistRepositoryPostgres from './infrastructure/qualification-checklist.repository.postgres.js'

export const adapters = Layer.mergeAll(
  ProcessScheduleReaderPostgres.layer,
  ProcessScheduleRepositoryPostgres.layer,
  QualificationChecklistReaderPostgres.layer,
  QualificationChecklistRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(ChecklistDataService.layer, CurrentChecklistService.layer)
export const workflows = ChecklistItemService.layer
