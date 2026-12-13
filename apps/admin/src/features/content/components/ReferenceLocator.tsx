import type { ContentDocumentsResponse } from '@inzpro/api-contracts/modules/content-catalogue/responses'
import { DocumentSectionAddress } from '@inzpro/domain/modules/learning-content/document-section-address'
import { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { listContentDocumentsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Empty, EmptyHeader, EmptyTitle } from '@inzpro/ui/components/empty'
import { Field, FieldDescription, FieldError, FieldLabel } from '@inzpro/ui/components/field'
import { Input } from '@inzpro/ui/components/input'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { Predicate, Schema } from 'effect'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { selectedChoiceRequest } from '~admin/lib/choice-requests'
import { m } from '~admin/paraglide/messages.js'

import type { DraftForm } from '../hooks/useDraftForm'
import { pageNumberOf } from '../utils/draft'
import { referenceLocation } from '../utils/labels'
import { ReferencePreview } from './ReferencePreview'
import { ReferenceWarnings } from './ReferenceWarnings'
import { UnitPicker } from './UnitPicker'

type ReferenceLocatorProps = {
  form: DraftForm
  index: number
  disabled: boolean
}

const addressOf = (value: string) => (Schema.is(DocumentSectionAddress)(value) ? value : null)

const editionOf = ({ data }: ContentDocumentsResponse) => data[0]?.currentEdition ?? null

export const ReferenceLocator: React.FC<ReferenceLocatorProps> = ({ form, index, disabled }) => {
  const { session } = staffRouteApi.useRouteContext()

  return (
    <form.Subscribe selector={state => state.values.references[index]}>
      {reference =>
        reference &&
        Schema.is(ReferenceDocumentId)(reference.documentId) && (
          <SuspenseQueryWrapper
            key={reference.documentId}
            fallback={<ReferenceLocatorSkeleton />}
          >
            <SuspenseQuery
              options={{
                ...listContentDocumentsQueryOptions(
                  apiHttpClient,
                  session.user.id,
                  selectedChoiceRequest(reference.documentId),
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
                    <UnitField
                      form={form}
                      index={index}
                      documentId={ReferenceDocumentId.make(reference.documentId)}
                      page={reference.page}
                      disabled={disabled}
                    />
                  ) : (
                    <PageField
                      form={form}
                      index={index}
                      pageCount={pageCount}
                      disabled={disabled}
                    />
                  )}
                  <ReferenceWarnings
                    documentId={ReferenceDocumentId.make(reference.documentId)}
                    address={addressOf(reference.address)}
                    page={pageNumberOf(reference.page)}
                    isCritical={reference.isCritical}
                    hasStructure={hasStructure}
                    pageCount={pageCount}
                  />
                  <ReferencePreview
                    documentId={ReferenceDocumentId.make(reference.documentId)}
                    address={addressOf(reference.address)}
                    page={pageNumberOf(reference.page)}
                  />
                </>
              )}
            </SuspenseQuery>
          </SuspenseQueryWrapper>
        )
      }
    </form.Subscribe>
  )
}

type UnitFieldProps = ReferenceLocatorProps & {
  documentId: ReferenceDocumentId
  page: string
}

const UnitField: React.FC<UnitFieldProps> = ({ form, index, documentId, page, disabled }) => {
  const chooseUnit = (address: string) => {
    form.setFieldValue(`references[${index}].address`, address)
    form.setFieldValue(`references[${index}].page`, '')
  }

  return (
    <form.Field name={`references[${index}].address`}>
      {field => (
        <Field>
          <FieldLabel htmlFor={field.name}>{m['content.unit']()}</FieldLabel>
          <UnitPicker
            id={field.name}
            documentId={documentId}
            address={addressOf(field.state.value)}
            location={referenceLocation({
              address: addressOf(field.state.value),
              page: pageNumberOf(page),
            })}
            disabled={disabled}
            onChoose={chooseUnit}
          />
        </Field>
      )}
    </form.Field>
  )
}

type PageFieldProps = ReferenceLocatorProps & { pageCount: number | null }

const PageField: React.FC<PageFieldProps> = ({ form, index, pageCount, disabled }) => (
  <form.Field name={`references[${index}].page`}>
    {field => {
      const isInvalid = field.state.meta.isTouched && !field.state.meta.isValid

      return (
        <Field data-invalid={isInvalid}>
          <FieldLabel htmlFor={field.name}>{m['content.page']()}</FieldLabel>
          <Input
            id={field.name}
            name={field.name}
            inputMode="numeric"
            value={field.state.value}
            onBlur={field.handleBlur}
            onChange={event => field.handleChange(event.target.value)}
            aria-invalid={isInvalid}
            disabled={disabled}
          />
          {pageCount !== null && (
            <FieldDescription>{m['content.pageCount']({ count: pageCount })}</FieldDescription>
          )}
          {isInvalid && <FieldError errors={field.state.meta.errors} />}
        </Field>
      )
    }}
  </form.Field>
)

const ReferenceLocatorSkeleton = () => (
  <Field>
    <Skeleton className="h-5 w-32" />
    <Skeleton className="h-9 w-full rounded-3xl" />
  </Field>
)
