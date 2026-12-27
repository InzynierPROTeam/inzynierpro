import { WebsitePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { ManagedWebsite } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { Schema } from 'effect'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'

import { useCheckWebsiteMutation } from '../hooks/useCheckWebsiteMutation'
import { useDeleteWebsiteMutation } from '../hooks/useDeleteWebsiteMutation'
import { useEditWebsiteMutation } from '../hooks/useEditWebsiteMutation'
import { websiteKindLabel } from '../lib/website-kind-label'
import { WebsiteForm } from './WebsiteForm'

type WebsiteCardProps = { website: ManagedWebsite }

export const WebsiteCard = ({ website }: WebsiteCardProps) => {
  const edit = useEditWebsiteMutation()
  const check = useCheckWebsiteMutation()
  const remove = useDeleteWebsiteMutation()
  const params = { websiteId: website.id }
  const title = website.label ?? websiteKindLabel(website.kind)

  return (
    <RecordCard
      title={title}
      summary={website.url}
      published={website.published}
      checkedAt={website.checkedAt}
      actions={
        <RecordActions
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
    </RecordCard>
  )
}
