import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { Array as Arr } from 'effect'
import { actionsColumn } from '~admin/components/DefaultDataTable'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { MoveButtons } from '~admin/components/MoveButtons'
import { StaticDataTable } from '~admin/components/StaticDataTable'
import { m } from '~admin/paraglide/messages.js'
import { movedBy } from '~admin/utils/moved-by'

import { reorderPathOralCategories } from '../actions'
import { useInvalidateOralCategories } from '../hooks/useInvalidateOralCategories'

type PathCategoryOrderProps = {
  pathId: QualificationPathId
  categories: ManagedOralCategories['categories']
}

const helper = createDataTableColumnHelper<ManagedOralCategories['categories'][number]>()

export const PathCategoryOrder = ({ pathId, categories }: PathCategoryOrderProps) => {
  const invalidate = useInvalidateOralCategories()
  const mutation = useMutation({ mutationFn: reorderPathOralCategories, onSuccess: invalidate })

  const ordered = categories
    .flatMap(category => {
      const assignment = category.paths.find(path => path.pathId === pathId)

      return assignment ? [{ ...category, position: assignment.position }] : []
    })
    .toSorted((first, second) => first.position - second.position)

  const move = (index: number, offset: number) => {
    const categoryIds = movedBy(ordered, index, offset).map(category => category.id)

    if (Arr.isReadonlyArrayNonEmpty(categoryIds)) {
      void toast.promise(mutation.mutateAsync({ params: { pathId }, payload: { categoryIds } }), {
        loading: { title: m['oralCategories.saving']() },
        success: { title: m['oralCategories.saved']() },
        error: { title: m['oralCategories.error']() },
      })
    }
  }

  const columns = helper.columns([
    helper.accessor('name', {
      header: m['oralCategories.name'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block min-w-48 wrap-anywhere whitespace-normal">{row.original.name}</span>
      ),
    }),
    helper.display({
      ...actionsColumn,
      cell: ({ row }) => (
        <MoveButtons
          upLabel={m['oralCategories.moveUp']({ name: row.original.name })}
          downLabel={m['oralCategories.moveDown']({ name: row.original.name })}
          pending={mutation.isPending}
          first={row.index === 0}
          last={row.index === ordered.length - 1}
          onMove={offset => move(row.index, offset)}
        />
      ),
    }),
  ])

  return ordered.length === 0 ? (
    <EmptyMessage title={m['oralCategories.noneOnPath']()} />
  ) : (
    <StaticDataTable
      label={m['oralCategories.order']()}
      columns={columns}
      rows={ordered}
      getRowId={row => row.id}
    />
  )
}
