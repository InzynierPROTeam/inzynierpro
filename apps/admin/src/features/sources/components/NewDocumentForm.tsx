import { Button } from '@inzpro/ui/components/button'
import { useNavigate } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import { createDocument } from '../actions'
import { DocumentForm } from './DocumentForm'

export const NewDocumentForm = () => {
  const navigate = useNavigate()

  return (
    <DocumentForm
      document={null}
      save={async payload => {
        const { id } = await createDocument({ payload })
        await navigate({ to: '/sources/$documentId', params: { documentId: id }, replace: true })
      }}
    >
      <Button
        type="submit"
        className="self-start"
      >
        {m['sources.save']()}
      </Button>
    </DocumentForm>
  )
}
