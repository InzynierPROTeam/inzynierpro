import { WebsitePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { ManagedWebsite } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { Schema } from 'effect'

import { useCheckWebsiteMutation } from '../hooks/useCheckWebsiteMutation'
import { useDeleteWebsiteMutation } from '../hooks/useDeleteWebsiteMutation'
import { useEditWebsiteMutation } from '../hooks/useEditWebsiteMutation'
import { websiteKindLabel } from '../lib/website-kind-label'
import { ContactCard } from './ContactCard'
import { ContactRecordActions } from './ContactRecordActions'
import { WebsiteForm } from './WebsiteForm'

type WebsiteCardProps = { website: ManagedWebsite }

export const WebsiteCard = ({ website }: WebsiteCardProps) => {
  const edit = useEditWebsiteMutation()
  const check = useCheckWebsiteMutation()
  const remove = useDeleteWebsiteMutation()
  const params = { websiteId: website.id }
  const title = website.label ?? websiteKindLabel(website.kind)

  return (
    <ContactCard
      title={title}
      summary={website.url}
      published={website.published}
      checkedAt={website.checkedAt}
      actions={
        <ContactRecordActions
          name={title}
          pending={check.isPending || remove.isPending}
          check={() => check.mutateAsync({ params })}
          remove={() => remove.mutateAsync({ params })}
        />
      }
    >
      <WebsiteForm
        website={website}
        pending={edit.isPending}
        save={async entry =>
          edit.mutateAsync({ params, payload: Schema.decodeSync(WebsitePayload)(entry) })
        }
      />
    </ContactCard>
  )
}
