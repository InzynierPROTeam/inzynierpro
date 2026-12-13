import type { ContentDocumentsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { listContentDocumentsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Field, FieldDescription, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate, Schema } from 'effect'
import { useId } from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

import { pageNumberOf } from '../utils/draft'
import { referenceLocation } from '../utils/labels'
import type { DraftReferenceValue } from '../validation'
import { ReferencePreview } from './ReferencePreview'
import { ReferenceWarnings } from './ReferenceWarnings'
import { UnitPicker } from './UnitPicker'

type ReferenceLocatorProps = {
  reference: DraftReferenceValue
  onChange: (value: DraftReferenceValue) => void
  disabled: boolean
}

const addressOf = (value: string) => (Schema.is(DocumentSectionAddress)(value) ? value : null)

const editionOf = ({ data }: ContentDocumentsResponse) => data[0]?.currentEdition ?? null

export const ReferenceLocator: React.FC<ReferenceLocatorProps> = ({
  reference,
  onChange,
  disabled,
}) => {
  const { session } = staffRouteApi.useRouteContext()
  const fieldId = useId()

  if (!Schema.is(ReferenceDocumentId)(reference.documentId)) {
    return null
  }

  const documentId = reference.documentId
  const address = addressOf(reference.address)
  const page = pageNumberOf(reference.page)
  const hasInvalidPage = reference.page !== '' && !/^[1-9][0-9]{0,5}$/.test(reference.page)

  return (
    <SuspenseQueryWrapper
      key={documentId}
      fallback={<ReferenceLocatorSkeleton />}
    >
      <SuspenseQuery
        options={{
          ...listContentDocumentsQueryOptions(
            apiHttpClient,
            session.user.id,
            selectedChoiceRequest(documentId),
          ),
          select: editionOf,
        }}
        isDataEmpty={Predicate.isNull}
        noDataFallback={
          <Empty className="p-4">
            <EmptyHeader>
              <EmptyTitle>{m['content.noEdition']()}</EmptyTitle>
            </EmptyHeader>
          </Empty>
        }
      >
        {({ hasStructure, pageCount }) => (
          <>
            {hasStructure || reference.address ? (
              <Field>
                <FieldLabel htmlFor={fieldId}>{m['content.unit']()}</FieldLabel>
                <UnitPicker
                  id={fieldId}
                  documentId={documentId}
                  address={address}
                  location={referenceLocation({ address, page })}
                  disabled={disabled}
                  onChoose={next => onChange({ ...reference, address: next, page: '' })}
                />
              </Field>
            ) : (
              <Field data-invalid={hasInvalidPage}>
                <FieldLabel htmlFor={fieldId}>{m['content.page']()}</FieldLabel>
                <Input
                  id={fieldId}
                  inputMode="numeric"
                  value={reference.page}
                  onChange={event => onChange({ ...reference, page: event.target.value })}
                  disabled={disabled}
                />
                {hasInvalidPage && <FieldError>{m['content.pageInvalid']()}</FieldError>}
                {pageCount !== null && (
                  <FieldDescription>
                    {m['content.pageCount']({ count: pageCount })}
                  </FieldDescription>
                )}
              </Field>
            )}
            <ReferenceWarnings
              documentId={documentId}
              address={address}
              page={page}
              isCritical={reference.isCritical}
              hasStructure={hasStructure}
              pageCount={pageCount}
            />
            <ReferencePreview
              documentId={documentId}
              address={address}
              page={page}
            />
          </>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}

const ReferenceLocatorSkeleton = () => (
  <Field>
    <Skeleton className="h-5 w-32" />
    <Skeleton className="h-9 w-full rounded-3xl" />
  </Field>
)
