import { Layer, type Option, type Redacted } from 'effect'

import { StaffAccess } from './application/StaffAccess.js'
import { StaffAccountData } from './application/StaffAccountData.js'
import { StaffChanges } from './application/StaffChanges.js'
import { StaffSeedAccess } from './application/StaffSeedAccess.js'
import * as BootstrapHandlers from './http/BootstrapHandlers.js'
import * as StaffHandlers from './http/StaffHandlers.js'
import * as SqlStaffAccessReader from './infrastructure/persistence/SqlStaffAccessReader.js'
import * as SqlStaffRepository from './infrastructure/persistence/SqlStaffRepository.js'
import * as SqlTeamReader from './infrastructure/persistence/SqlTeamReader.js'

export const adapters = Layer.mergeAll(
  SqlStaffAccessReader.layer,
  SqlStaffRepository.layer,
  SqlTeamReader.layer,
)

export const services = Layer.mergeAll(
  StaffAccountData.layer,
  StaffChanges.layer,
  StaffSeedAccess.layer,
).pipe(Layer.provideMerge(StaffAccess.layer))

export const handlers = Layer.mergeAll(StaffHandlers.layer, BootstrapHandlers.layer)

export const bootstrapToken = (token: Option.Option<Redacted.Redacted>) =>
  Layer.succeed(BootstrapHandlers.AdminBootstrapToken, token)
