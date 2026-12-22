import { Layer } from 'effect'

import { TeamAccessService } from './application/ReplaceTeamMemberAccessService.js'
import { TeamMemberService } from './application/RequireTeamMemberService.js'
import { StaffAccessService } from './application/SaveStaffAccessService.js'
import { StaffAccountService } from './application/StaffAccountService.js'
import { StaffActivityService } from './application/StaffActivityService.js'
import * as StaffReaderPostgres from './infrastructure/SqlStaffReader.js'
import * as StaffRepositoryPostgres from './infrastructure/SqlStaffRepository.js'
import * as TeamReaderPostgres from './infrastructure/SqlTeamReader.js'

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
