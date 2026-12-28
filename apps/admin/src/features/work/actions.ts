import { runApi } from '@inzpro/api-client/lib/run-api'
import * as chamberUpdates from '@inzpro/api-client/modules/chamber-updates'
import * as workItems from '@inzpro/api-client/modules/work-items'
import { apiHttpClient } from '~admin/lib/api-client'

export const assignWork = (req: workItems.AssignWorkRequest) =>
  runApi(workItems.assignWork(req), apiHttpClient)

export const assessRecall = (req: workItems.AssessRecallRequest) =>
  runApi(workItems.assessRecall(req), apiHttpClient)

export const prioritizeWork = (req: workItems.PrioritizeWorkRequest) =>
  runApi(workItems.prioritizeWork(req), apiHttpClient)

export const changeWorkStatus = (req: workItems.ChangeWorkStatusRequest) =>
  runApi(workItems.changeWorkStatus(req), apiHttpClient)

export const moveSource = (req: workItems.MoveSourceRequest) =>
  runApi(workItems.moveSource(req), apiHttpClient)

export const mergeWork = (req: workItems.MergeWorkRequest) =>
  runApi(workItems.mergeWork(req), apiHttpClient)

export const noteWork = (req: workItems.NoteWorkRequest) =>
  runApi(workItems.noteWork(req), apiHttpClient)

export const redactField = (req: workItems.RedactFieldRequest) =>
  runApi(workItems.redactField(req), apiHttpClient)

export const detachSource = (req: workItems.DetachSourceRequest) =>
  runApi(workItems.detachSource(req), apiHttpClient)

export const restoreField = (req: workItems.RestoreFieldRequest) =>
  runApi(workItems.restoreField(req), apiHttpClient)

export const createTask = (req: workItems.CreateTaskRequest) =>
  runApi(workItems.createTask(req), apiHttpClient)

export const getOriginal = (req: workItems.GetOriginalRequest) =>
  runApi(workItems.getOriginal(req), apiHttpClient)

export const decideNoReferenceImpact = (req: workItems.DecideNoReferenceImpactRequest) =>
  runApi(workItems.decideNoReferenceImpact(req), apiHttpClient)

export const confirmReferenceCheck = (req: workItems.ConfirmReferenceCheckRequest) =>
  runApi(workItems.confirmReferenceCheck(req), apiHttpClient)

export const applyChamberUpdate = (req: chamberUpdates.ApplyChamberUpdateRequest) =>
  runApi(chamberUpdates.applyChamberUpdate(req), apiHttpClient)

export const rejectChamberUpdate = (req: chamberUpdates.RejectChamberUpdateRequest) =>
  runApi(chamberUpdates.rejectChamberUpdate(req), apiHttpClient)
