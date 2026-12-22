import { Layer } from 'effect'

import { CalendarLockService } from './application/CalendarLockService.js'
import * as ChamberContactsReaderPostgres from './infrastructure/SqlChamberContactsReader.js'
import * as ChamberContactsRepositoryPostgres from './infrastructure/SqlChamberContactsRepository.js'
import * as ExamCalendarReaderPostgres from './infrastructure/SqlExamCalendarReader.js'
import * as ExamCalendarRepositoryPostgres from './infrastructure/SqlExamCalendarRepository.js'

export const adapters = Layer.mergeAll(
  ChamberContactsReaderPostgres.layer,
  ChamberContactsRepositoryPostgres.layer,
  ExamCalendarReaderPostgres.layer,
  ExamCalendarRepositoryPostgres.layer,
)

export const services = CalendarLockService.layer
