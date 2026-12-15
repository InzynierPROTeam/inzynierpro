import { type SourceDocument } from '@inzpro/api-contracts/modules/learning-content/responses'
import { Button } from '@inzpro/ui/components/button'
import { m } from '~admin/paraglide/messages.js'

import { editDocument } from '../actions'
import { DocumentForm } from './DocumentForm'

type EditDocumentFormProps = { document: typeof SourceDocument.Type }

export const EditDocumentForm = ({ document: doc }: EditDocumentFormProps) => (
  <DocumentForm
    document={doc}
    save={async payload => {
      await editDocument({ params: { documentId: doc.id }, payload })
    }}
  >
    <Button
      type="submit"
      className="self-start"
      variant="outline"
    >
      {m['sources.save']()}
    </Button>
  </DocumentForm>
)
