import { Layer } from 'effect'

import { ChecklistItemService } from './application/ChecklistItemService.js'
import { CurrentChecklistService } from './application/CurrentChecklistService.js'
import { ChecklistDataService } from './application/LearnerDataService.js'
import * as QualificationChecklistReaderPostgres from './infrastructure/SqlQualificationChecklistReader.js'
import * as QualificationChecklistRepositoryPostgres from './infrastructure/SqlQualificationChecklistRepository.js'

export const adapters = Layer.mergeAll(
  QualificationChecklistReaderPostgres.layer,
  QualificationChecklistRepositoryPostgres.layer,
)

export const services = Layer.mergeAll(ChecklistDataService.layer, CurrentChecklistService.layer)
export const workflows = ChecklistItemService.layer
