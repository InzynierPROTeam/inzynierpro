import type { ManagedOralCategories } from '@inzpro/api-contracts/modules/oral-categories/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Button } from '@inzpro/ui/components/button'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { Array as Arr } from 'effect'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { EmptyMessage } from '~admin/components/EmptyMessage'
import { m } from '~admin/paraglide/messages.js'
import { movedBy } from '~admin/utils/moved-by'

import { reorderPathOralCategories } from '../actions'
import { useInvalidateOralCategories } from '../hooks/useInvalidateOralCategories'

type PathCategoryOrderProps = {
  pathId: QualificationPathId
  categories: ManagedOralCategories['categories']
}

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

  return ordered.length === 0 ? (
    <EmptyMessage title={m['oralCategories.noneOnPath']()} />
  ) : (
    <ol className="flex w-full max-w-2xl flex-col gap-2">
      {ordered.map((category, index) => (
        <li
          key={category.id}
          className="flex min-w-0 items-center gap-2"
        >
          <span className="min-w-0 flex-1 text-sm wrap-anywhere">{category.name}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m['oralCategories.moveUp']({ name: category.name })}
            disabled={mutation.isPending || index === 0}
            onClick={() => move(index, -1)}
          >
            <ArrowUp aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={m['oralCategories.moveDown']({ name: category.name })}
            disabled={mutation.isPending || index === ordered.length - 1}
            onClick={() => move(index, 1)}
          >
            <ArrowDown aria-hidden="true" />
          </Button>
        </li>
      ))}
    </ol>
  )
}
