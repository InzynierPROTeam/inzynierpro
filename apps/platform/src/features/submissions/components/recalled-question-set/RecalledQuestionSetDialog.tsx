import { PageLimit } from '@inzpro/domain/common/pagination'
import { maxUserQualificationPaths } from '@inzpro/domain/modules/preparation/config'
import { pathsQueryOptions } from '@inzpro/queries/modules/preparation/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@inzpro/ui/components/dialog'
import { MessageSquarePlus } from 'lucide-react'
import { useState } from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~platform/components/SuspenseQueryBoundary'
import { authenticatedRouteApi } from '~platform/features/auth/utils'
import { resolveSelectedPath } from '~platform/features/examPaths/stores'
import { apiHttpClient } from '~platform/lib/api-client'

import { RecalledQuestionSetForm } from './RecalledQuestionSetForm'

export const RecalledQuestionSetDialog = () => {
  const {
    selectedPathId,
    session: { user },
  } = authenticatedRouteApi.useRouteContext()

  const [isOpen, setIsOpen] = useState(false)

  return (
    <SuspenseQueryWrapper
      fallback={null}
      errorFallback={() => null}
    >
      <SuspenseQuery
        options={pathsQueryOptions(apiHttpClient, user.id, {
          query: { limit: PageLimit.make(maxUserQualificationPaths) },
        })}
        isDataEmpty={data => data.data.every(path => path.archived)}
        noDataFallback={null}
      >
        {data => {
          const activePaths = data.data.filter(path => !path.archived)
          const initialPath = resolveSelectedPath(activePaths, selectedPathId)

          return (
            initialPath !== undefined && (
              <Dialog
                open={isOpen}
                onOpenChange={setIsOpen}
              >
                <DialogTrigger render={<Button variant="ghost" />}>
                  <MessageSquarePlus />
                  Zgłoś pytania z egzaminu
                </DialogTrigger>
                <DialogContent className="max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Pytania z Twojego egzaminu</DialogTitle>
                    <DialogDescription>
                      Zapisz pytania, które pamiętasz. Dane egzaminu uzupełniliśmy z Twojej ścieżki
                      i celu.
                    </DialogDescription>
                  </DialogHeader>
                  <RecalledQuestionSetForm
                    paths={activePaths}
                    initialPath={initialPath}
                    onDone={() => setIsOpen(false)}
                  />
                </DialogContent>
              </Dialog>
            )
          )
        }}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
