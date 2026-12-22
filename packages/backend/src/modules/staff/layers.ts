import { Layer } from 'effect'

import { TeamAccessService } from './application/replace-team-member-access.service.js'
import { TeamMemberService } from './application/require-team-member.service.js'
import { StaffAccessService } from './application/save-staff-access.service.js'
import { StaffAccountService } from './application/staff-account.service.js'
import { StaffActivityService } from './application/staff-activity.service.js'
import * as StaffReaderPostgres from './infrastructure/staff.reader.postgres.js'
import * as StaffRepositoryPostgres from './infrastructure/staff.repository.postgres.js'
import * as TeamReaderPostgres from './infrastructure/team.reader.postgres.js'

export const adapters = Layer.mergeAll(
  StaffReaderPostgres.layer,
  StaffRepositoryPostgres.layer,
  TeamReaderPostgres.layer,
)

export const services = Layer.mergeAll(
  StaffAccessService.layer,
  StaffAccountService.layer,
  StaffActivityService.layer,
  TeamMemberService.layer,
)

export const workflows = TeamAccessService.layer
