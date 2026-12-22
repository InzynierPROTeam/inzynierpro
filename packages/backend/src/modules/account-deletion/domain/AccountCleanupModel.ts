import { UserId } from '@inzpro/domain/modules/identity/user'
import { Schema } from 'effect'

export const AccountCleanupJob = Schema.Struct({ userId: UserId })

export type AccountCleanupJob = typeof AccountCleanupJob.Type
