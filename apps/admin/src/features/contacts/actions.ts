import { runApi } from '@inzpro/api-client/lib/run-api'
import * as contacts from '@inzpro/api-client/modules/admin-contacts'
import { apiHttpClient } from '~admin/lib/api-client'

export const createOffice = (req: contacts.CreateOfficeRequest) =>
  runApi(contacts.createOffice(req), apiHttpClient)

export const editOffice = (req: contacts.EditOfficeRequest) =>
  runApi(contacts.editOffice(req), apiHttpClient)

export const deleteOffice = (req: contacts.DeleteOfficeRequest) =>
  runApi(contacts.deleteOffice(req), apiHttpClient)

export const checkOffice = (req: contacts.CheckOfficeRequest) =>
  runApi(contacts.checkOffice(req), apiHttpClient)

export const createWebsite = (req: contacts.CreateWebsiteRequest) =>
  runApi(contacts.createWebsite(req), apiHttpClient)

export const editWebsite = (req: contacts.EditWebsiteRequest) =>
  runApi(contacts.editWebsite(req), apiHttpClient)

export const deleteWebsite = (req: contacts.DeleteWebsiteRequest) =>
  runApi(contacts.deleteWebsite(req), apiHttpClient)

export const checkWebsite = (req: contacts.CheckWebsiteRequest) =>
  runApi(contacts.checkWebsite(req), apiHttpClient)

export const checkChamberContacts = (req: contacts.CheckChamberContactsRequest) =>
  runApi(contacts.checkChamberContacts(req), apiHttpClient)
