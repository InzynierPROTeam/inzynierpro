import type { ManagedOffice } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { Link } from '@tanstack/react-router'
import { EditRecordLink } from '~admin/features/chambers/components/EditRecordLink'
import { RecordActions } from '~admin/features/chambers/components/RecordActions'
import { RecordCard } from '~admin/features/chambers/components/RecordCard'

import { useCheckOfficeMutation } from '../hooks/useCheckOfficeMutation'
import { useDeleteOfficeMutation } from '../hooks/useDeleteOfficeMutation'
import { contactsRouteApi } from '../utils'

type OfficeCardProps = { office: ManagedOffice }

export const OfficeCard = ({ office }: OfficeCardProps) => {
  const routeParams = contactsRouteApi.useParams()
  const check = useCheckOfficeMutation()
  const remove = useDeleteOfficeMutation()
  const params = { officeId: office.id }
  const title = office.name

  return (
    <RecordCard
      title={title}
      summary={office.address}
      published={office.published}
      checkedAt={office.checkedAt}
      actions={
        <>
          <EditRecordLink
            link={
              <Link
                to="/chamber-contacts/$ownerKind/$ownerId/offices/$officeId"
                params={{ ...routeParams, officeId: office.id }}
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
