import {
  contentAvailabilityValues,
  fullContentAvailability,
} from '@inzpro/domain/modules/learning-content/document-edition'
import { Button } from '@inzpro/ui/components/button'
import { useNavigate } from '@tanstack/react-router'
import { m } from '~admin/paraglide/messages.js'

import { createEdition } from '../actions'
import { newEditionRouteApi } from '../utils'
import { EditionForm } from './EditionForm'

export const NewEditionForm = () => {
  const params = newEditionRouteApi.useParams()
  const navigate = useNavigate()

  return (
    <EditionForm
      edition={null}
      availableModes={contentAvailabilityValues.filter(mode => mode !== fullContentAvailability)}
      save={async payload => {
        const { id } = await createEdition({ params, payload })
        await navigate({
          to: '/sources/editions/$editionId',
          params: { editionId: id },
          replace: true,
        })
      }}
    >
      {({ busy }) => (
        <Button
          type="submit"
          disabled={busy}
        >
          {m['sources.saveEdition']()}
        </Button>
      )}
    </EditionForm>
  )
}
