import { runApi } from '@inzpro/api-client/lib/run-api'
import {
  addTeamMember,
  changeTeamMemberAccess,
  removeTeamMember,
  type AddTeamMemberRequest,
  type ChangeTeamMemberAccessRequest,
  type RemoveTeamMemberRequest,
} from '@inzpro/api-client/modules/staff'
import { apiHttpClient } from '~admin/lib/api-client'

export const addMember = (req: AddTeamMemberRequest) => runApi(addTeamMember(req), apiHttpClient)

export const changeMemberAccess = (req: ChangeTeamMemberAccessRequest) =>
  runApi(changeTeamMemberAccess(req), apiHttpClient)

export const removeMember = (req: RemoveTeamMemberRequest) =>
  runApi(removeTeamMember(req), apiHttpClient)
