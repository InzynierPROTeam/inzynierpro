import { Layer } from 'effect'

import { ChamberContacts } from './application/ChamberContacts.js'
import { ChamberDataAudit } from './application/ChamberDataAudit.js'
import { ChamberRecords } from './application/ChamberRecords.js'
import { ChamberUpdateProposalLookup } from './application/ChamberUpdateProposalLookup.js'
import { ChamberUpdateProposals } from './application/ChamberUpdateProposals.js'
import { ChamberUpdates } from './application/ChamberUpdates.js'
import { ExamCalendar } from './application/ExamCalendar.js'
import { ExamSelection } from './application/ExamSelection.js'
import { ExamSessionEditing } from './application/ExamSessionEditing.js'
import { OfficialProcess } from './application/OfficialProcess.js'
import { QualificationDirectory } from './application/QualificationDirectory.js'
import { QualificationPaths } from './application/QualificationPaths.js'
import { StageDateEditing } from './application/StageDateEditing.js'
import * as AdminChambersHandlers from './http/AdminChambersHandlers.js'
import * as AdminContactsHandlers from './http/AdminContactsHandlers.js'
import * as AdminPathCatalogueHandlers from './http/AdminPathCatalogueHandlers.js'
import * as AdminProcessHandlers from './http/AdminProcessHandlers.js'
import * as ExamCalendarHandlers from './http/ExamCalendarHandlers.js'
import * as QualificationPathsHandlers from './http/QualificationPathsHandlers.js'
import * as SqlChamberContactReader from './infrastructure/persistence/SqlChamberContactReader.js'
import * as SqlChamberContactRepository from './infrastructure/persistence/SqlChamberContactRepository.js'
import * as SqlChamberDataReader from './infrastructure/persistence/SqlChamberDataReader.js'
import * as SqlChamberDirectoryRepository from './infrastructure/persistence/SqlChamberDirectoryRepository.js'
import * as SqlChamberUpdateProposalReader from './infrastructure/persistence/SqlChamberUpdateProposalReader.js'
import * as SqlChamberUpdateProposalRepository from './infrastructure/persistence/SqlChamberUpdateProposalRepository.js'
import * as SqlExamCalendarReader from './infrastructure/persistence/SqlExamCalendarReader.js'
import * as SqlExamCalendarRepository from './infrastructure/persistence/SqlExamCalendarRepository.js'
import * as SqlManagedChamberReader from './infrastructure/persistence/SqlManagedChamberReader.js'
import * as SqlManagedContactReader from './infrastructure/persistence/SqlManagedContactReader.js'
import * as SqlManagedProcessReader from './infrastructure/persistence/SqlManagedProcessReader.js'
import * as SqlOfficialProcessReader from './infrastructure/persistence/SqlOfficialProcessReader.js'
import * as SqlPathCatalogueReader from './infrastructure/persistence/SqlPathCatalogueReader.js'
import * as SqlPathCatalogueRepository from './infrastructure/persistence/SqlPathCatalogueRepository.js'
import * as SqlProcessEditingRepository from './infrastructure/persistence/SqlProcessEditingRepository.js'
import * as SqlQualificationCatalogueReader from './infrastructure/persistence/SqlQualificationCatalogueReader.js'
import * as SqlQualificationDirectoryReader from './infrastructure/persistence/SqlQualificationDirectoryReader.js'
import * as SqlQualificationPathRepository from './infrastructure/persistence/SqlQualificationPathRepository.js'

export const adapters = Layer.mergeAll(
  SqlChamberContactReader.layer,
  SqlChamberDataReader.layer,
  SqlChamberContactRepository.layer,
  SqlChamberDirectoryRepository.layer,
  SqlChamberUpdateProposalReader.layer,
  SqlChamberUpdateProposalRepository.layer,
  SqlExamCalendarReader.layer,
  SqlExamCalendarRepository.layer,
  SqlManagedChamberReader.layer,
  SqlManagedContactReader.layer,
  SqlOfficialProcessReader.layer,
  SqlPathCatalogueReader.layer,
  SqlProcessEditingRepository.layer,
  SqlManagedProcessReader.layer,
  SqlPathCatalogueRepository.layer,
  SqlQualificationCatalogueReader.layer,
  SqlQualificationDirectoryReader.layer,
  SqlQualificationPathRepository.layer,
)

export const services = Layer.mergeAll(
  ChamberUpdates.layer,
  ChamberUpdateProposals.layer,
  ChamberUpdateProposalLookup.layer,
  ChamberContacts.layer,
  ChamberDataAudit.layer,
  ExamCalendar.layer,
  ExamSelection.layer,
  OfficialProcess.layer,
  QualificationDirectory.layer,
  QualificationPaths.layer,
).pipe(
  Layer.provideMerge(ChamberRecords.layer),
  Layer.provideMerge(Layer.mergeAll(ExamSessionEditing.layer, StageDateEditing.layer)),
)

export const handlers = Layer.mergeAll(
  AdminChambersHandlers.layer,
  AdminContactsHandlers.layer,
  AdminProcessHandlers.layer,
  AdminPathCatalogueHandlers.layer,
  ExamCalendarHandlers.layer,
  QualificationPathsHandlers.layer,
)
