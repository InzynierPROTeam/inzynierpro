import {
  AdminRoleRequired,
  LastAdminRequired,
  StaffAccountNotFound,
  StaffBootstrapClosed,
  StaffBootstrapTokenInvalid,
  StaffPermissionRequired,
  TeamMemberExists,
  TeamMemberNotFound,
} from '@inzpro/api-contracts/modules/staff/errors'
import { RouteNotFound } from '@inzpro/api-contracts/utils/api-error'
import { Effect } from 'effect'

export const staffPermissionRequired = Effect.fail(new StaffPermissionRequired())

export const adminRoleRequired = Effect.fail(new AdminRoleRequired())

export const staffAccountNotFound = Effect.fail(new StaffAccountNotFound())

export const staffBootstrapClosed = Effect.fail(new StaffBootstrapClosed())

export const staffBootstrapTokenInvalid = Effect.fail(new StaffBootstrapTokenInvalid())

export const staffBootstrapUnavailable = Effect.fail(new RouteNotFound())

export const teamMemberNotFound = Effect.fail(new TeamMemberNotFound())

export const teamMemberExists = Effect.fail(new TeamMemberExists())

export const lastAdminRequired = Effect.fail(new LastAdminRequired())
