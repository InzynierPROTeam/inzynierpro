import { WebsitePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
} from '@inzpro/ui/components/section-header'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Schema } from 'effect'
import { BackLink } from '~admin/components/BackLink'
import { m } from '~admin/paraglide/messages.js'

import { useCreateWebsiteMutation } from '../hooks/useCreateWebsiteMutation'
import { WebsiteForm } from './WebsiteForm'

const route = getRouteApi(
  '/_authenticated/_staff/chambers/contacts/$ownerKind/$ownerId_/add-website',
)

export const NewWebsiteSection = () => {
  const params = route.useParams()
  const navigate = useNavigate()
  const create = useCreateWebsiteMutation()

  return (
    <section className="app-layout-section max-w-3xl gap-6">
      <BackLink fallback={{ to: '/chambers/contacts/$ownerKind/$ownerId', params }} />
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['contacts.addWebsite']()}</SectionHeaderTitle>
        </SectionHeaderContent>
      </SectionHeader>
      <WebsiteForm
        pending={create.isPending}
        save={async entry => {
          await create.mutateAsync({ params, payload: Schema.decodeSync(WebsitePayload)(entry) })
          await navigate({ to: '/chambers/contacts/$ownerKind/$ownerId', params })
        }}
      />
    </section>
  )
}
