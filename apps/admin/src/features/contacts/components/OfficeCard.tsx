import { OfficePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { ManagedOffice } from '@inzpro/api-contracts/modules/admin-contacts/responses'
import { Schema } from 'effect'

import { useCheckOfficeMutation } from '../hooks/useCheckOfficeMutation'
import { useDeleteOfficeMutation } from '../hooks/useDeleteOfficeMutation'
import { useEditOfficeMutation } from '../hooks/useEditOfficeMutation'
import { ContactCard } from './ContactCard'
import { ContactRecordActions } from './ContactRecordActions'
import { OfficeForm } from './OfficeForm'

type OfficeCardProps = { office: ManagedOffice }

export const OfficeCard = ({ office }: OfficeCardProps) => {
  const edit = useEditOfficeMutation()
  const check = useCheckOfficeMutation()
  const remove = useDeleteOfficeMutation()
  const params = { officeId: office.id }
  const title = office.name

  return (
    <ContactCard
      title={title}
      summary={office.address}
      published={office.published}
      checkedAt={office.checkedAt}
      actions={
        <ContactRecordActions
          name={title}
          pending={check.isPending || remove.isPending}
          check={() => check.mutateAsync({ params })}
          remove={() => remove.mutateAsync({ params })}
        />
      }
    >
      <OfficeForm
        office={office}
        pending={edit.isPending}
        save={async entry =>
          edit.mutateAsync({ params, payload: Schema.decodeSync(OfficePayload)(entry) })
        }
      />
    </ContactCard>
  )
}
