import { OfficePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { useCreateOfficeMutation } from '../hooks/useCreateOfficeMutation'
import { OfficeForm } from './OfficeForm'

const route = getRouteApi(
  '/_authenticated/_staff/chambers/contacts/$ownerKind/$ownerId_/add-office',
)

export const NewOfficeSection = () => {
  const params = route.useParams()
  const navigate = useNavigate()
  const create = useCreateOfficeMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chambers/contacts/$ownerKind/$ownerId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['contacts.addOffice']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <OfficeForm
        pending={create.isPending}
        save={async entry => {
          await create.mutateAsync({ params, payload: Schema.decodeSync(OfficePayload)(entry) })
          await navigate({ to: '/chambers/contacts/$ownerKind/$ownerId', params })
        }}
      />
    </section>
  )
}
