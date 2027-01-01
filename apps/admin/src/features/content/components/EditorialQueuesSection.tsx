import { editorialQueuesQueryOptions } from '@inzpro/queries/modules/content-proposals/queries'
import { Button } from '@inzpro/ui/components/button'
import { Input } from '@inzpro/ui/components/input'
import {
  SectionHeader,
  SectionHeaderContent,
  SectionHeaderTitle,
  SectionHeaderDescription,
} from '@inzpro/ui/components/section-header'
import { Skeleton } from '@inzpro/ui/components/skeleton'
import { toast } from '@inzpro/ui/components/toast'
import { getRouteApi } from '@tanstack/react-router'
import { constFalse } from 'effect/Function'
import { Copy } from 'lucide-react'
import { useState } from 'react'
import { SuspenseQuery, SuspenseQueryWrapper } from '~admin/components/SuspenseQueryBoundary'
import { staffRouteApi } from '~admin/features/staff/utils'
import { apiHttpClient } from '~admin/lib/api-client'
import { m } from '~admin/paraglide/messages.js'

import { editorialPrompt, queues, type Queue } from '../utils/editorial-prompt'
import { EditorialFiltersPanel } from './EditorialFiltersPanel'

const route = getRouteApi('/_authenticated/_staff/ai-work')
const initialTotal = '20'

export const EditorialQueuesSection = () => {
  const filters = route.useSearch()
  const { session } = staffRouteApi.useRouteContext()
  const [queue, setQueue] = useState<Queue>('editing')
  const [total, setTotal] = useState(initialTotal)
  const count = Number(total)

  const prompt =
    Number.isSafeInteger(count) && count > 0 ? editorialPrompt(queue, filters, count) : ''

  const copy = () =>
    void navigator.clipboard.writeText(prompt).then(
      () => toast.success({ title: m['aiWork.copied']() }),
      () => toast.error({ title: m['aiWork.error']() }),
    )

  return (
    <section className="app-layout-section gap-6">
      <SectionHeader>
        <SectionHeaderContent>
          <SectionHeaderTitle render={<h1 />}>{m['aiWork.title']()}</SectionHeaderTitle>
          <SectionHeaderDescription>{m['aiWork.intro']()}</SectionHeaderDescription>
        </SectionHeaderContent>
      </SectionHeader>
      <div className="flex flex-col gap-3">
        <SuspenseQueryWrapper
          fallback={
            <>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {['editing', 'verification', 'corrections', 'images'].map(key => (
                  <div
                    key={key}
                    className="flex flex-col gap-1 rounded-xl border p-4"
                  >
                    <Skeleton className="h-5 w-2/3" />
                    <Skeleton className="h-8 w-12" />
                  </div>
                ))}
              </div>
              <Skeleton className="h-5 w-1/2" />
            </>
          }
        >
          <SuspenseQuery
            options={editorialQueuesQueryOptions(apiHttpClient, session.user.id, {
              payload: filters,
            })}
            isDataEmpty={constFalse}
          >
            {data => (
              <>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {queues.map(key => (
                    <button
                      type="button"
                      key={key}
                      aria-label={m[`aiWork.${key}`]()}
                      aria-pressed={key === queue}
                      onClick={() => setQueue(key)}
                      className="hover:bg-muted aria-pressed:border-primary aria-pressed:bg-primary/5 flex cursor-pointer flex-col gap-1 rounded-xl border p-4 text-left text-sm font-medium"
                    >
                      <span>{m[`aiWork.${key}`]()}</span>
                      <strong className="text-2xl tabular-nums">{data[key]}</strong>
                    </button>
                  ))}
                </div>
                <p className="text-muted-foreground text-sm">{m['aiWork.progress'](data)}</p>
              </>
            )}
          </SuspenseQuery>
        </SuspenseQueryWrapper>
      </div>
      <EditorialFiltersPanel />
      <article className="flex min-w-0 flex-col gap-4 rounded-2xl border p-5">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="mr-auto text-lg font-semibold">{m[`aiWork.${queue}`]()}</h2>
          <label className="flex items-center gap-2 text-sm">
            {m['aiWork.total']()}
            <Input
              type="number"
              min={1}
              value={total}
              onChange={event => setTotal(event.target.value)}
              className="w-24"
            />
          </label>
          <Button
            disabled={!prompt}
            onClick={copy}
          >
            <Copy />
            {m['aiWork.copy']()}
          </Button>
        </div>
        <p className="bg-muted rounded-xl p-4 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">
          {prompt}
        </p>
      </article>
    </section>
  )
}
