import type { ScopedPath } from '@inzpro/api-contracts/modules/syllabi/responses'
import type { QualificationPathId } from '@inzpro/domain/modules/qualification-paths/qualification-path'
import { Button } from '@inzpro/ui/components/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@inzpro/ui/components/card'
import { toast } from '@inzpro/ui/components/toast'
import { useMutation } from '@tanstack/react-query'
import { Array as Arr } from 'effect'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { m } from '~admin/paraglide/messages.js'
import { movedBy } from '~admin/utils/moved-by'

import { reorderPathDocuments } from '../actions'
import { useInvalidateSyllabi } from '../hooks/useInvalidateSyllabi'

type PathDocumentOrderProps = {
  pathId: QualificationPathId
  documents: ScopedPath['documents']
}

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

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m['syllabi.pathDocuments']()}</h2>
        </CardTitle>
        <CardDescription>{m['syllabi.pathDocumentsHint']()}</CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-2">
          {documents.map((document, index) => (
            <li
              key={document.id}
              className="flex min-w-0 items-center gap-2"
            >
              <span className="min-w-0 flex-1 text-sm">
                <span className="font-medium">{document.abbreviation}</span>{' '}
                <span className="text-muted-foreground">{document.title}</span>
              </span>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m['syllabi.moveUp']({ title: document.title })}
                disabled={mutation.isPending || index === 0}
                onClick={() => move(index, -1)}
              >
                <ArrowUp aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={m['syllabi.moveDown']({ title: document.title })}
                disabled={mutation.isPending || index === documents.length - 1}
                onClick={() => move(index, 1)}
              >
                <ArrowDown aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
