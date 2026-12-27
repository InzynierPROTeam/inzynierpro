import type {
  CreateChecklistItemError,
  CreateProcessStageError,
  EditProcessStageError,
  SaveStageDateError,
} from '@inzpro/api-client/modules/admin-process'
import {
  ChecklistOrderExists,
  ProcessStageCodeExists,
  ProcessStageOrderExists,
} from '@inzpro/api-contracts/modules/admin-process/errors'
import { toast } from '@inzpro/ui/components/toast'
import { Schema } from 'effect'
import { m } from '~admin/paraglide/messages.js'

type SaveError =
  | CreateProcessStageError
  | EditProcessStageError
  | SaveStageDateError
  | CreateChecklistItemError

const failureTitle = (error: SaveError) => {
  if (Schema.is(ProcessStageCodeExists)(error)) {
    return m['process.codeTaken']()
  }

  return Schema.is(ProcessStageOrderExists)(error) || Schema.is(ChecklistOrderExists)(error)
    ? m['process.orderTaken']()
    : m['records.error']()
}

export const saveWithToast = (saving: Promise<object | void>) =>
  void toast.promise(saving, {
    loading: { title: m['records.saving']() },
    success: { title: m['records.saved']() },
    error: (error: SaveError) => ({ title: failureTitle(error) }),
  })
