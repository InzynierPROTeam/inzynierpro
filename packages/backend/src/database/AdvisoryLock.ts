export type AdvisoryLockScope = 'eli-identifier' | 'staff-management' | 'work-target'

export const advisoryLockKey = (scope: AdvisoryLockScope, identity = '') => `${scope}:${identity}`
