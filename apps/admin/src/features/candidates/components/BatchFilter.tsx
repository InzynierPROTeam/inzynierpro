import { PageNumber } from '@inzpro/domain/common/pagination'
import { listCandidateBatchesQueryOptions } from '@inzpro/queries/modules/candidates/queries'
import { Button } from '@inzpro/ui/components/button'
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverTitle,
} from '@inzpro/ui/components/popover'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { joinWithDivider } from '@inzpro/utils/string'
import { Link } from '@tanstack/react-router'
import { ChevronDown, Layers } from 'lucide-react'
import { useState } from 'react'
import { PageControls } from '~admin/components/PageControls'
import { SuspenseQueryWrapper, SuspenseQuery } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { queueRoute } from '../utils'

export const BatchFilter = () => {
  const { session } = staffRouteApi.useRouteContext()
  const search = queueRoute.useSearch()
  const navigate = queueRoute.useNavigate()
  const [open, setOpen] = useState(false)
  const all = joinWithDivider([m['candidates.batch'](), m['candidates.all']()], ' · ')

  const changePage = (page: number) =>
    void navigate({
      search: { ...search, batches: PageNumber.make(page) },
      replace: true,
    })

  return (
    <SuspenseQueryWrapper fallback={<Skeleton className="h-10 w-40" />}>
      <SuspenseQuery
        options={listCandidateBatchesQueryOptions(apiHttpClient, session.user.id, {
          query: { page: search.batches },
        })}
        isDataEmpty={() => false}
      >
        {({ data, meta }) => (
          <Popover
            open={open}
            onOpenChange={setOpen}
          >
            <PopoverTrigger
              render={
                <Button
                  variant="outline"
                  className="max-w-full min-w-0"
                />
              }
            >
              <Layers />
              <span className="truncate">
                {search.batchId
                  ? (data.find(batch => batch.id === search.batchId)?.label ??
                    m['candidates.batch']())
                  : all}
              </span>
              <ChevronDown />
            </PopoverTrigger>
            <PopoverContent align="start">
              <PopoverTitle>{m['candidates.batches']()}</PopoverTitle>
              <div className="flex max-h-64 flex-col overflow-y-auto">
                {[{ id: undefined, label: all, count: undefined }, ...data].map(batch => (
                  <Button
                    key={batch.id ?? 'all'}
                    variant={search.batchId === batch.id ? 'secondary' : 'ghost'}
                    className="h-auto justify-between gap-2 text-left whitespace-normal"
                    render={
                      <Link
                        to="/candidates"
                        replace
                        search={{ ...search, batchId: batch.id, page: undefined }}
                        onClick={() => setOpen(false)}
                      />
                    }
                  >
                    <span className="wrap-anywhere">{batch.label}</span>
                    <span className="text-muted-foreground tabular-nums">{batch.count}</span>
                  </Button>
                ))}
              </div>
              <PageControls
                meta={meta}
                onPageChange={changePage}
              />
            </PopoverContent>
          </Popover>
        )}
      </SuspenseQuery>
    </SuspenseQueryWrapper>
  )
}
