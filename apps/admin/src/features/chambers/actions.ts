import { runApi } from '@inzpro/api-client/lib/run-api'
import * as chambers from '@inzpro/api-client/modules/admin-chambers'
import { apiHttpClient } from '~admin/lib/api-client'

export const createDistrictChamber = (req: chambers.CreateDistrictChamberRequest) =>
  runApi(chambers.createDistrictChamber(req), apiHttpClient)

export const editDistrictChamber = (req: chambers.EditDistrictChamberRequest) =>
  runApi(chambers.editDistrictChamber(req), apiHttpClient)

export const deleteDistrictChamber = (req: chambers.DeleteDistrictChamberRequest) =>
  runApi(chambers.deleteDistrictChamber(req), apiHttpClient)

export const checkDistrictChamber = (req: chambers.CheckDistrictChamberRequest) =>
  runApi(chambers.checkDistrictChamber(req), apiHttpClient)
