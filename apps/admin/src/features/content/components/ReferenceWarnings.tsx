import { CatalogueDocumentMaterialNotFound } from '@inzpro/api-contracts/modules/content-catalogue/errors'
import type {
  DocumentPageCount,
  DocumentPageNumber,
} from '@inzpro/domain/modules/learning-content/document-edition'
import type { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { getCatalogueDocumentFragmentQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Alert, AlertDescription } from '@inzpro/ui/components/alert'
import { Schema } from 'effect'
import { TriangleAlert } from 'lucide-react'
import {
  DefaultErrorFallback,
  SuspenseQuery,
  SuspenseQueryWrapper,
} from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

type ReferenceWarningsProps = {
  documentId: ReferenceDocumentId
  address: DocumentSectionAddress | null
  page: DocumentPageNumber | null
  isCritical: boolean
  hasStructure: boolean
  pageCount: DocumentPageCount | null
}

export const ReferenceWarnings: React.FC<ReferenceWarningsProps> = ({
  documentId,
  address,
  page,
  isCritical,
  hasStructure,
  pageCount,
}) => {
  const namesNoPlace = address === null && page === null
  const isUnlocated = isCritical && namesNoPlace && (hasStructure || pageCount !== null)
  const isPastLastPage = page !== null && pageCount !== null && page > pageCount

  return (
    <>
      {isUnlocated && <ReferenceWarning>{m['content.referenceUnlocated']()}</ReferenceWarning>}
      {isPastLastPage && <ReferenceWarning>{m['content.pageStale']({ page })}</ReferenceWarning>}
      {address !== null && (
        <StaleUnitWarning
          documentId={documentId}
          address={address}
        />
      )}
    </>
  )
}

type StaleUnitWarningProps = {
  documentId: ReferenceDocumentId
  address: DocumentSectionAddress
}

const StaleUnitWarning: React.FC<StaleUnitWarningProps> = ({ documentId, address }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <SuspenseQueryWrapper
      key={address}
      fallback={null}
      errorFallback={props =>
        Schema.is(CatalogueDocumentMaterialNotFound)(props.error) ? (
          <ReferenceWarning>{m['content.unitStale']()}</ReferenceWarning>
        ) : (
          <DefaultErrorFallback {...props} />
        )
      }
    >
      <SuspenseQuery
        options={getCatalogueDocumentFragmentQueryOptions(apiHttpClient, session.user.id, {
          params: { documentId },
          query: { address },
        })}
        isDataEmpty={() => false}
      >
        {() => null}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

type ReferenceWarningProps = { children: React.ReactNode }

const ReferenceWarning: React.FC<ReferenceWarningProps> = ({ children }) => (
  <Alert variant="destructive">
    <TriangleAlert />
    <AlertDescription>{children}</AlertDescription>
  </Alert>
)
