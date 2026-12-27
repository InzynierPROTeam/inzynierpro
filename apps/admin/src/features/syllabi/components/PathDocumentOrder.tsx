import type { ScopedPath } from '@inzpro/api-contracts/modules/syllabi/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { Array as Arr } from 'effect'
import { actionsColumn } from '~admin/components/DefaultDataTable'
import { MoveButtons } from '~admin/components/MoveButtons'
import { StaticDataTable } from '~admin/components/StaticDataTable'
import { m } from '~admin/paraglide/messages.js'
import { movedBy } from '~admin/utils/moved-by'

import { reorderPathDocuments } from '../actions'
import { useInvalidateSyllabi } from '../hooks/useInvalidateSyllabi'

type PathDocumentOrderProps = {
  pathId: QualificationPathId
  documents: ScopedPath['documents']
}

const helper = createDataTableColumnHelper<ScopedPath['documents'][number]>()

export const PathDocumentOrder = ({ pathId, documents }: PathDocumentOrderProps) => {
  const invalidate = useInvalidateSyllabi()
  const mutation = useMutation({ mutationFn: reorderPathDocuments, onSuccess: invalidate })

  const move = (index: number, offset: number) => {
    const documentIds = movedBy(documents, index, offset).map(document => document.id)

    if (Arr.isReadonlyArrayNonEmpty(documentIds)) {
      void toast.promise(mutation.mutateAsync({ params: { pathId }, payload: { documentIds } }), {
        loading: { title: m['syllabi.saving']() },
        success: { title: m['syllabi.saved']() },
        error: { title: m['syllabi.error']() },
      })
    }
  }

  const columns = helper.columns([
    helper.accessor('abbreviation', {
      header: m['sources.abbreviation'](),
      enableSorting: false,
      cell: ({ row }) => <span className="font-medium">{row.original.abbreviation}</span>,
    }),
    helper.accessor('title', {
      header: m['sources.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block min-w-48 wrap-anywhere whitespace-normal">{row.original.title}</span>
      ),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <MoveButtons
          upLabel={m['syllabi.moveUp']({ title: row.original.title })}
          downLabel={m['syllabi.moveDown']({ title: row.original.title })}
          pending={mutation.isPending}
          first={row.index === 0}
          last={row.index === documents.length - 1}
          onMove={offset => move(row.index, offset)}
        />
      ),
    }),
  ])

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 className="text-lg font-medium">{m['syllabi.pathDocuments']()}</h2>
      <p className="text-muted-foreground text-sm">{m['syllabi.pathDocumentsHint']()}</p>
      <StaticDataTable
        label={m['syllabi.pathDocuments']()}
        columns={columns}
        rows={documents}
        getRowId={row => row.id}
      />
    </div>
  )
}
