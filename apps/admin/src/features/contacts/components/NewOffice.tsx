import { OfficePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { ChamberOwnerParams } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { Button } from '@inzpro/ui/components/button'
import { Schema } from 'effect'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useCreateOfficeMutation } from '../hooks/useCreateOfficeMutation'
import { OfficeForm } from './OfficeForm'

type NewOfficeProps = { params: typeof ChamberOwnerParams.Type }

export const NewOffice = ({ params }: NewOfficeProps) => {
  const create = useCreateOfficeMutation()
  const [adding, setAdding] = useState(false)

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <Button
        variant="outline"
        className="self-start"
        aria-expanded={adding}
        onClick={() => setAdding(open => !open)}
      >
        <Plus />
        {m['contacts.addOffice']()}
      </Button>
      {adding && (
        <OfficeForm
          pending={create.isPending}
          save={async entry => {
            await create.mutateAsync({ params, payload: Schema.decodeSync(OfficePayload)(entry) })
            setAdding(false)
          }}
        />
      )}
    </div>
  )
}
