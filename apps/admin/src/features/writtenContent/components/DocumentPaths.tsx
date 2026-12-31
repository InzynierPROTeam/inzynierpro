import type { ContentPath } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { ContentDocumentsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { listContentDocumentsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { FieldLegend, FieldSet } from '@inzpro/ui/components/field'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { PathTree, PathTreeSkeleton } from '~admin/features/content/components/PathTree'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

const documentPaths = ({ data }: ContentDocumentsResponse) => data[0]?.paths

const isMissing = (paths: ReturnType<typeof documentPaths>): paths is undefined =>
  paths === undefined

type DocumentPathsProps = {
  documentId: ReferenceDocumentId
  value: ReadonlyArray<QualificationPathId> | undefined
  children: (paths: ReadonlyArray<ContentPath>) => React.ReactNode
  disabled: boolean
  onChange: (pathIds: Array<QualificationPathId>) => void
}

export const DocumentPaths: React.FC<DocumentPathsProps> = ({
  documentId,
  value,
  disabled,
  children,
  onChange,
}) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <FieldSet>
      <FieldLegend variant="label">{m['content.paths']()}</FieldLegend>
      <SuspenseQueryWrapper
        key={documentId}
        fallback={<PathTreeSkeleton />}
      >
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
            <>
              <PathTree
                paths={paths}
                value={value ?? paths.map(path => path.id)}
                onValueChange={onChange}
                disabled={disabled}
              />
              {children(paths.filter(path => value === undefined || value.includes(path.id)))}
            </>
          )}
        </SuspenseQuery>
      </SuspenseQueryWrapper>
    </FieldSet>
  )
}
