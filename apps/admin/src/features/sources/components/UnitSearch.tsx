import { PageNumber } from '@inzpro/domain/common/pagination'
import type { ReferenceDocumentId } from '@inzpro/domain/modules/learning-content/reference-document'
import { searchDocumentUnitsQueryOptions } from '@inzpro/queries/modules/content-catalogue/queries'
import { Button } from '@inzpro/ui/components/button'
import { scrollToUnit } from '@inzpro/ui/components/document-units'
import { Input } from '@inzpro/ui/components/input'
import { useForm } from '@tanstack/react-form'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { SearchSnippet } from '~admin/features/content/components/SearchSnippet'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { editionRouteApi } from '../utils'

const firstPage = 1
const debounceMs = 300

type UnitSearchProps = { documentId: ReferenceDocumentId }

export const UnitSearch = ({ documentId }: UnitSearchProps) => {
  const { session } = staffRouteApi.useRouteContext()
  const { editionId } = editionRouteApi.useParams()
  const [request, setRequest] = useState({ search: '', page: firstPage })

  const form = useForm({
    defaultValues: { search: '' },
    listeners: {
      onChangeDebounceMs: debounceMs,
      onChange: ({ formApi }) =>
        setRequest({ search: formApi.state.values.search.trim(), page: firstPage }),
    },
  })

  const results = useQuery({
    ...searchDocumentUnitsQueryOptions(apiHttpClient, session.user.id, {
      params: { documentId },
      query: { search: request.search, page: PageNumber.make(request.page) },
    }),
    enabled: !!request.search,
  })

  return (
    <div className="flex flex-col gap-3">
      <form.Field name="search">
        {field => (
          <Input
            type="search"
            aria-label={m['sources.unitSearch']()}
            placeholder={m['sources.unitSearch']()}
            value={field.state.value}
            onChange={event => field.handleChange(event.target.value)}
          />
        )}
      </form.Field>
      {results.data?.data.map(hit => (
        <div key={hit.address}>
          <Button
            variant="link"
            disabled={hit.editionId !== editionId}
            onClick={() => scrollToUnit(hit.address)}
          >
            {hit.address}
          </Button>
          <SearchSnippet match={hit} />
        </div>
      ))}
      {results.data && results.data.meta.total > results.data.meta.limit && (
        <div className="flex gap-2">
          <Button
            disabled={request.page === firstPage}
            onClick={() => setRequest({ ...request, page: request.page - 1 })}
          >
            {m['common.previousPage']()}
          </Button>
          <Button
            disabled={request.page * results.data.meta.limit >= results.data.meta.total}
            onClick={() => setRequest({ ...request, page: request.page + 1 })}
          >
            {m['common.nextPage']()}
          </Button>
        </div>
      )}
    </div>
  )
}
