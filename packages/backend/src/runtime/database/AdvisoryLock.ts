export type AdvisoryLockScope =
  | 'eli-identifier'
  | 'material-update'
  | 'staff-management'
  | 'work-target'

export const advisoryLockKey = (scope: AdvisoryLockScope, identity = '') => `${scope}:${identity}`
