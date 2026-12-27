import type { ManagedWebsite } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { Link } from '@tanstack/react-router'
import { EditRecordLink } from '~admin/features/chambers/components/EditRecordLink'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'

import { useCheckWebsiteMutation } from '../hooks/useCheckWebsiteMutation'
import { useDeleteWebsiteMutation } from '../hooks/useDeleteWebsiteMutation'
import { websiteKindLabel } from '../lib/website-kind-label'
import { contactsRouteApi } from '../utils'

type WebsiteCardProps = { website: ManagedWebsite }

export const WebsiteCard = ({ website }: WebsiteCardProps) => {
  const routeParams = contactsRouteApi.useParams()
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
        <>
          <EditRecordLink
            link={
              <Link
                to="/chamber-contacts/$ownerKind/$ownerId/websites/$websiteId"
                params={{ ...routeParams, websiteId: website.id }}
              />
            }
          />
          <RecordActions
            name={title}
            pending={check.isPending || remove.isPending}
            check={() => check.mutateAsync({ params })}
            remove={() => remove.mutateAsync({ params })}
          />
        </>
      }
    />
  )
}
