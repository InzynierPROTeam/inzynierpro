import { CurrentUser } from '@inzpro/api-contracts/middleware/authentication/current-user'
import { ChamberRecordNotFound } from '@inzpro/api-contracts/modules/admin-chambers/errors'
import { StaffPermissionRequired } from '@inzpro/api-contracts/modules/staff/errors'
import {
  officeContactRecord,
  websiteContactRecord,
} from '@inzpro/domain/modules/exam-calendar/chamber-contact'
import { Effect } from 'effect'
import { HttpApiBuilder } from 'effect/http-api'
import { ServerApi } from '~backend/runtime/http/ServerApi.js'

import * as CheckChamberContactsCommand from '../application/CheckChamberContactsCommand.js'
import * as CheckContactRecordCommand from '../application/CheckContactRecordCommand.js'
import * as CreateChamberOfficeCommand from '../application/CreateChamberOfficeCommand.js'
import * as CreateChamberWebsiteCommand from '../application/CreateChamberWebsiteCommand.js'
import * as DeleteContactRecordCommand from '../application/DeleteContactRecordCommand.js'
import * as EditChamberOfficeCommand from '../application/EditChamberOfficeCommand.js'
import * as EditChamberWebsiteCommand from '../application/EditChamberWebsiteCommand.js'
import * as GetChamberContactsQuery from '../application/GetChamberContactsQuery.js'
import * as AdminContactsRequestMapper from './AdminContactsRequestMapper.js'
import * as AdminContactsResponseMapper from './AdminContactsResponseMapper.js'

export const layer = HttpApiBuilder.group(ServerApi, 'AdminContacts', handlers =>
  handlers
    .handle('GetChamberContacts', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          GetChamberContactsQuery.execute({
            actorId: user.id,
            owner: AdminContactsRequestMapper.chamberOwner(params),
          }),
        ),
        Effect.map(AdminContactsResponseMapper.toContactsResponse),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
        }),
      ),
    )
    .handle('CreateChamberOffice', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateChamberOfficeCommand.execute({
            actorId: user.id,
            owner: AdminContactsRequestMapper.chamberOwner(params),
            entry: AdminContactsRequestMapper.officeEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('EditChamberOffice', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditChamberOfficeCommand.execute({
            actorId: user.id,
            officeId: params.officeId,
            entry: AdminContactsRequestMapper.officeEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('DeleteChamberOffice', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DeleteContactRecordCommand.execute({
            actorId: user.id,
            record: { type: officeContactRecord, id: params.officeId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CheckChamberOffice', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckContactRecordCommand.execute({
            actorId: user.id,
            record: { type: officeContactRecord, id: params.officeId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CreateChamberWebsite', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CreateChamberWebsiteCommand.execute({
            actorId: user.id,
            owner: AdminContactsRequestMapper.chamberOwner(params),
            entry: AdminContactsRequestMapper.websiteEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('EditChamberWebsite', ({ params, payload }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          EditChamberWebsiteCommand.execute({
            actorId: user.id,
            websiteId: params.websiteId,
            entry: AdminContactsRequestMapper.websiteEntry(payload),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('DeleteChamberWebsite', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          DeleteContactRecordCommand.execute({
            actorId: user.id,
            record: { type: websiteContactRecord, id: params.websiteId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CheckChamberWebsite', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckContactRecordCommand.execute({
            actorId: user.id,
            record: { type: websiteContactRecord, id: params.websiteId },
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    )
    .handle('CheckChamberContacts', ({ params }) =>
      CurrentUser.pipe(
        Effect.flatMap(user =>
          CheckChamberContactsCommand.execute({
            actorId: user.id,
            owner: AdminContactsRequestMapper.chamberOwner(params),
          }),
        ),
        Effect.catchTags({
          StaffPermissionMissing: () => Effect.fail(new StaffPermissionRequired()),
          ChamberRecordNotFound: () => Effect.fail(new ChamberRecordNotFound()),
        }),
      ),
    ),
)
