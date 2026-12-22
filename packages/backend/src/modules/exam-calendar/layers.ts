import { Layer } from 'effect'

import { CalendarLockService } from './application/calendar-lock.service.js'
import * as ChamberContactsReaderPostgres from './infrastructure/chamber-contacts.reader.postgres.js'
import * as ChamberContactsRepositoryPostgres from './infrastructure/chamber-contacts.repository.postgres.js'
import * as ExamCalendarReaderPostgres from './infrastructure/exam-calendar.reader.postgres.js'
import * as ExamCalendarRepositoryPostgres from './infrastructure/exam-calendar.repository.postgres.js'

export const adapters = Layer.mergeAll(
  ChamberContactsReaderPostgres.layer,
  ChamberContactsRepositoryPostgres.layer,
  ExamCalendarReaderPostgres.layer,
  ExamCalendarRepositoryPostgres.layer,
)

export const services = CalendarLockService.layer
