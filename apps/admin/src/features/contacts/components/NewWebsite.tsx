import { WebsitePayload } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import type { ChamberOwnerParams } from '@inzpro/api-contracts/modules/admin-contacts/requests'
import { Button } from '@inzpro/ui/components/button'
import { Schema } from 'effect'
import { Plus } from 'lucide-react'
import { useState } from 'react'
import { m } from '~admin/paraglide/messages.js'

import { useCreateWebsiteMutation } from '../hooks/useCreateWebsiteMutation'
import { WebsiteForm } from './WebsiteForm'

type NewWebsiteProps = { params: typeof ChamberOwnerParams.Type }

export const NewWebsite = ({ params }: NewWebsiteProps) => {
  const create = useCreateWebsiteMutation()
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
        {m['contacts.addWebsite']()}
      </Button>
      {adding && (
        <WebsiteForm
          pending={create.isPending}
          save={async entry => {
            await create.mutateAsync({ params, payload: Schema.decodeSync(WebsitePayload)(entry) })
            setAdding(false)
          }}
        />
      )}
    </div>
  )
}
