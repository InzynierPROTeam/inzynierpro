import type { ScopedPath, SyllabusOptions } from '@inzpro/api-contracts/modules/syllabi/responses'
import { createDataTableColumnHelper } from '@inzpro/ui/components/data-table/columns'
import { formatDate } from '@inzpro/utils/date'
import { joinWithDivider } from '@inzpro/utils/string'
import { StaticDataTable } from '~admin/components/StaticDataTable'
import { m } from '~admin/paraglide/messages.js'
import { getLocale } from '~admin/paraglide/runtime.js'

import { depthNames, unspecifiedDepth } from '../utils'

type PathVersionsProps = {
  versions: ScopedPath['versions']
  documents: ScopedPath['documents']
  sessions: SyllabusOptions['sessions']
}

const helper = createDataTableColumnHelper<ScopedPath['versions'][number]>()

export const PathVersions = ({ versions, documents, sessions }: PathVersionsProps) => {
  const sessionNames = new Map(
    sessions.map(session => [
      session.id,
      joinWithDivider([session.name, formatDate(session.writtenAt, undefined, getLocale())], ' '),
    ]),
  )

  const abbreviations = new Map(documents.map(document => [document.id, document.abbreviation]))

  const columns = helper.columns([
    helper.accessor('label', {
      header: m['sources.label'](),
      enableSorting: false,
      cell: ({ row }) => <span className="font-medium">{row.original.label}</span>,
    }),
    helper.accessor('sessionIds', {
      header: m['syllabi.sessions'](),
      enableSorting: false,
      cell: ({ row }) => (
        <span className="block min-w-40 whitespace-normal">
          {row.original.sessionIds.length === 0
            ? m['syllabi.noListSessions']()
            : row.original.sessionIds.map(id => sessionNames.get(id)).join(', ')}
        </span>
      ),
    }),
    helper.accessor('documents', {
      header: m['syllabi.documents'](),
      enableSorting: false,
      cell: ({ row }) => (
        <ul className="flex min-w-48 flex-col gap-1 whitespace-normal">
          {row.original.documents.map(listed => (
            <li key={listed.documentId}>
              {joinWithDivider(
                [
                  abbreviations.get(listed.documentId),
                  listed.depth === null ? null : depthNames[listed.depth ?? unspecifiedDepth](),
                  listed.partialScope,
                ],
                ' · ',
              )}
            </li>
          ))}
        </ul>
      ),
    }),
  ])

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 className="text-lg font-medium">{m['syllabi.pathLists']()}</h2>
      <StaticDataTable
        label={m['syllabi.pathLists']()}
        columns={columns}
        rows={versions}
        getRowId={row => String(row.version)}
      />
    </div>
  )
}
