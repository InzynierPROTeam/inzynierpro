import type {
  GetChecklistHistoryRequest,
  GetProcessGuideRequest,
  OpenChecklistRequest,
} from '@inzpro/api-client/modules/qualification-process'
import type { UserId } from '@inzpro/domain/modules/identity/user'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'

export const qualificationProcessKeys = {
  all: ['qualification-process'] as const,
  account: (userId: UserId) => [...qualificationProcessKeys.all, 'account', userId] as const,
  path: (userId: UserId, id: QualificationPathId) =>
    [...qualificationProcessKeys.account(userId), 'path', id] as const,
  checklists: (userId: UserId, id: QualificationPathId) =>
    [...qualificationProcessKeys.path(userId, id), 'checklists'] as const,
  getProcessGuide: (userId: UserId, req: GetProcessGuideRequest) =>
    [
      ...qualificationProcessKeys.path(userId, req.params.qualificationPathId),
      'getProcessGuide',
      req,
    ] as const,
  openChecklist: (userId: UserId, req: OpenChecklistRequest) =>
    [
      ...qualificationProcessKeys.checklists(userId, req.params.qualificationPathId),
      'openChecklist',
      req,
    ] as const,
  getChecklistHistory: (userId: UserId, req: GetChecklistHistoryRequest) =>
    [
      ...qualificationProcessKeys.checklists(userId, req.params.qualificationPathId),
      'getChecklistHistory',
      req,
    ] as const,
}
