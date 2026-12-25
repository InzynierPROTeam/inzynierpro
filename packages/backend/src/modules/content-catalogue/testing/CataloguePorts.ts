import { contentEditPermission } from '@inzpro/domain/common/permission'
import { UserId } from '@inzpro/domain/modules/identity/user'
import { DocumentEditionId } from '@inzpro/domain/modules/learning-content/document-edition'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { Effect, Layer, Schema } from 'effect'
import { DocumentSection } from '~backend/modules/sources/public.js'
import { StaffAccess, StaffPermissionMissing } from '~backend/modules/staff/public.js'

export const editor = UserId.make('10000000-0000-7000-8000-000000000001')

export const outsider = UserId.make('10000000-0000-7000-8000-000000000002')

export const refusal = new StaffPermissionMissing({
  permission: contentEditPermission,
})

export const staffAccess = Layer.mock(StaffAccess)({
  requireContentAccess: userId => (userId === editor ? Effect.void : Effect.fail(refusal)),
})

// SAFETY: a query hands a reader's answer on without looking inside it.
export const answerOf = (name: string) => name as never

export const edition = {
  id: DocumentEditionId.make('20000000-0000-7000-8000-000000000001'),
  label: 'Current',
}

export const sectionAt = (address: string, parent?: string) =>
  Schema.decodeSync(DocumentSection)({
    address: DocumentSectionAddress.make(address),
    parentAddress: parent ?? null,
    title: null,
    marker: address,
    status: 'in_force',
    content: null,
  })
