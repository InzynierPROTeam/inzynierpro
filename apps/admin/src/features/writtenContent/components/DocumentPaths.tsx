import type { ContentDocumentsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { listContentDocumentsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { PathTree, PathTreeSkeleton } from '~admin/features/content/components/PathTree'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'

type DocumentPathsProps = {
  form: DraftForm
  disabled: boolean
}

export const DocumentPaths: React.FC<DocumentPathsProps> = ({ form, disabled }) => (
  <form.Subscribe selector={state => state.values.documentId}>
    {documentId =>
      documentId && (
        <FieldSet>
          <FieldLegend variant="label">{m['content.paths']()}</FieldLegend>
          <SuspenseQueryWrapper
            key={documentId}
            fallback={<PathTreeSkeleton />}
          >
            <ChosenDocumentPaths
              form={form}
              documentId={ReferenceDocumentId.make(documentId)}
              disabled={disabled}
            />
          </SuspenseQueryWrapper>
        </FieldSet>
      )
    }
  </form.Subscribe>
)

type ChosenDocumentPathsProps = DocumentPathsProps & { documentId: ReferenceDocumentId }

const documentPaths = ({ data }: ContentDocumentsResponse) => data[0]?.paths

const isMissing = (paths: ReturnType<typeof documentPaths>): paths is undefined =>
  paths === undefined

const ChosenDocumentPaths: React.FC<ChosenDocumentPathsProps> = ({
  form,
  documentId,
  disabled,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQuery
      options={{
        ...listContentDocumentsQueryOptions(
          apiHttpClient,
          session.user.id,
          selectedChoiceRequest(documentId),
        ),
        select: documentPaths,
      }}
      isDataEmpty={isMissing}
    >
      {paths => (
        <form.Field name="pathIds">
          {field => (
            <PathTree
              paths={paths}
              value={field.state.value ?? paths.map(path => path.id)}
              onValueChange={field.handleChange}
              disabled={disabled}
            />
          )}
        </form.Field>
      )}
    </SuspenseQuery>
  )
}
