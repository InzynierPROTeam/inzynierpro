import { Layer } from 'effect'

import { LearnerPaths } from './application/LearnerPaths.js'
import { PathAssignments } from './application/PathAssignments.js'
import { PreparationAccess } from './application/PreparationAccess.js'
import { PreparationAccountData } from './application/PreparationAccountData.js'
import * as PreparationHandlers from './http/PreparationHandlers.js'
import * as QualificationProcessHandlers from './http/QualificationProcessHandlers.js'
import * as SqlAssignmentRepository from './infrastructure/persistence/SqlAssignmentRepository.js'
import * as SqlChecklistReader from './infrastructure/persistence/SqlChecklistReader.js'
import * as SqlChecklistRepository from './infrastructure/persistence/SqlChecklistRepository.js'
import * as SqlPathReader from './infrastructure/persistence/SqlPathReader.js'

export const adapters = Layer.mergeAll(
  SqlAssignmentRepository.layer,
  SqlChecklistReader.layer,
  SqlChecklistRepository.layer,
  SqlPathReader.layer,
)

export const services = Layer.mergeAll(
  LearnerPaths.layer,
  PathAssignments.layer,
  PreparationAccess.layer,
  PreparationAccountData.layer,
)

export const handlers = Layer.mergeAll(
  PreparationHandlers.layer,
  QualificationProcessHandlers.layer,
)
