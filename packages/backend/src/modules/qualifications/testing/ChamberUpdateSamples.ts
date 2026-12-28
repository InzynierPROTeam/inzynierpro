import { GeneralChamberId } from '@inzpro/domain/modules/exam-calendar/general-chamber'
import { WorkItemId } from '@inzpro/domain/modules/work-items/work-item'
import { DateTime, Option } from 'effect'

import type { ChamberUpdate } from '../domain/ChamberUpdate.js'
import { officeEntry, officeId } from './ContactStubs.js'

export const proposalItemId = WorkItemId.make('40000000-0000-7000-8000-000000000201')

export const createdAt = DateTime.makeUnsafe('2027-01-01T00:00:00.000Z')

export const generalChamberId = GeneralChamberId.make('50000000-0000-7000-8000-000000000001')

export const generalOwner = { kind: 'general' as const, id: generalChamberId }

export const officeChange = {
  kind: 'office',
  owner: generalOwner,
  officeId: Option.some(officeId),
  entry: { ...officeEntry, address: 'ul. Nowa 2' },
} satisfies ChamberUpdate

export const officeBefore: ChamberUpdate = { ...officeChange, entry: officeEntry }
