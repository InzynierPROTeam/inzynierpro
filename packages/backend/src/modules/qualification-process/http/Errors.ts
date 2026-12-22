import {
  ChecklistItemNotFound,
  ChecklistNotCurrent,
} from '@inzpro/api-contracts/modules/qualification-process/errors'
import { Effect } from 'effect'

export const checklistNotCurrent = Effect.fail(new ChecklistNotCurrent())

export const checklistItemNotFound = Effect.fail(new ChecklistItemNotFound())
